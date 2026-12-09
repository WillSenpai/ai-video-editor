"""Voce dei video con Voice Studio (profilo «Voce Video»): genera, controlla, rigenera, monta.

Uso:
  python voce_studio.py <cartella-voce> [--tentativi 3] [--profilo 9736f430] [--solo-blocchi 2,5 (ritocco, 24 bit)] [--senza-montaggio] [--velocita 1.15]

<cartella-voce> contiene:
  voce-studio.txt  L'UNICA fonte del testo: è esattamente lo script che William approva nella pagina «Studio video»
                   (regola di William, 09/12/2026). Solo testo: solo gli accenti dell'ortografia normale (è, perché, più, città…), nessun accento tonico aggiunto (William, 09/12/2026), MAIUSCOLO per l'enfasi,
                   NESSUNA parola tra parentesi quadre (né tag di tono né [PAUSA x]: William, 09/12/2026; se ce n'è
                   una il programma si ferma). Un blocco (separato da una riga vuota) = una generazione,
                   al massimo ~60 s di parlato. NUMERI SEMPRE IN LETTERE: se c'è una cifra il programma si ferma.
                   A Voice Studio va il blocco così com'è, tolti solo i [PAUSA x] (le pause le fa voce_montaggio).
  copione.txt      generato dal programma da voce-studio.txt (tag tolti, [PAUSA x] tenuti) per voce_montaggio --copione.

Per ogni blocco: genera con un seed, trascrive con whisper.cpp, confronta parola per parola con il testo
(tag tolti, accenti ignorati, cifre della trascrizione convertite in lettere) e cerca i tag letti ad alta voce.
Se ci sono differenze rigenera con un altro seed, fino a --tentativi; tiene il tentativo con meno errori.
Poi unisce i blocchi (voce-originale.wav), passa da voce_montaggio.py (voce-montata.wav, parole e edl)
e scrive rapporto-voce.json/md. I seed scelti restano in pezzi.json: un blocco già buono non si rigenera
finché il suo testo non cambia (si forza con --solo-blocchi).

Il programma controlla testo, pause e misure; timbro, naturalezza ed emozione li giudica William all'ascolto.
"""
import argparse, difflib, hashlib, json, re, subprocess, sys, time, unicodedata, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
HOME = Path.home()
API = "http://127.0.0.1:3900"
PROFILO = "9736f430"  # «Voce Video»
WHISPER = HOME / ".local/whisper/cuda/Release/whisper-cli.exe"
MODEL = HOME / ".cache/eyes/models/ggml-large-v3-turbo-q5_0.bin"
VS_PY = HOME / "VoiceStudio-Firmato/python.exe"
VS_RES = HOME / "AppData/Local/Programs/VoiceStudio/resources"
TAG = re.compile(r"\[[^\]]*\]")
PAUSA = re.compile(r"\[PAUSA\s+[\d.,]+\s*\]", re.I)


def da_inviare(blocco: str) -> str:
    """Il blocco come va a Voice Studio: identico allo script approvato, tolti solo i [PAUSA x]."""
    return re.sub(r"[ \t]{2,}", " ", PAUSA.sub(" ", blocco)).strip()

# ---------------------------------------------------------------- numeri in lettere (italiano)
U = "zero uno due tre quattro cinque sei sette otto nove dieci undici dodici tredici quattordici quindici sedici diciassette diciotto diciannove".split()
D = "_ _ venti trenta quaranta cinquanta sessanta settanta ottanta novanta".split()


def lettere(n: int) -> str:
    if n < 20:
        return U[n]
    if n < 100:
        d, u = divmod(n, 10)
        t = D[d]
        if u in (1, 8):
            t = t[:-1]
        return t + (U[u] if u else "")
    if n < 1000:
        c, r = divmod(n, 100)
        t = ("" if c == 1 else U[c]) + "cento"
        if r and r // 10 == 8:
            t = t[:-1]
        return t + (lettere(r) if r else "")
    if n < 1_000_000:
        m, r = divmod(n, 1000)
        t = "mille" if m == 1 else lettere(m) + "mila"
        return t + (lettere(r) if r else "")
    if n < 1_000_000_000:
        m, r = divmod(n, 1_000_000)
        t = "unmilione" if m == 1 else lettere(m) + "milioni"
        return t + (lettere(r) if r else "")
    m, r = divmod(n, 1_000_000_000)
    t = "unmiliardo" if m == 1 else lettere(m) + "miliardi"
    return t + (lettere(r) if r else "")


def norm(w: str) -> str:
    return re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", w.lower()).encode("ascii", "ignore").decode())


def parole_attese(testo: str) -> list[str]:
    pulito = TAG.sub(" ", testo)
    return [n for n in (norm(w) for w in re.split(r"[\s\-–—'’]+", pulito)) if n]


def parole_sentite(testo: str) -> list[str]:
    out = []
    for w in re.split(r"[\s\-–—'’]+", testo):
        w = w.strip(".,;:!?«»\"()")
        if w.lower() in ("jr", "jr."):  # whisper abbrevia «Junior»
            out.append("junior")
            continue
        if w.endswith("%") and re.fullmatch(r"\d+(,\d+)?%", w):  # «40%» = «quaranta per cento»
            out += parole_sentite(w[:-1]) + ["per", "cento"]
            continue
        if re.fullmatch(r"\d{1,3}(\.\d{3})+|\d+", w):
            out.append(lettere(int(w.replace(".", ""))))
        elif re.fullmatch(r"\d+,\d+", w):
            a, b = w.split(",")
            out += [lettere(int(a)), "virgola", lettere(int(b))]
        elif (n := norm(w)):
            out.append(n)
    return out


def confronta(attese, sentite, tag_parole):
    """Differenze parola per parola. Le parole composte vengono confrontate anche unite (ventiquattro = venti quattro)."""
    a, s = "".join(attese), "".join(sentite)
    diff = []
    sm = difflib.SequenceMatcher(a=attese, b=sentite, autojunk=False)
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == "equal":
            continue
        att, sen = " ".join(attese[i1:i2]), " ".join(sentite[j1:j2])
        if att.replace(" ", "") == sen.replace(" ", ""):
            continue  # stessa sequenza scritta staccata o unita
        diff.append({"tipo": op, "atteso": att, "sentito": sen})
    letti = sorted({w for w in sentite if w in tag_parole and w not in attese})
    return diff, letti, a == s


# ---------------------------------------------------------------- motore
def pronto() -> bool:
    try:
        with urllib.request.urlopen(API + "/health", timeout=2) as r:
            return json.load(r).get("status") == "ok"
    except Exception:
        return False


def avvia_motore(log: Path):
    if pronto():
        return
    print("Avvio il motore di Voice Studio…", flush=True)
    flags = getattr(subprocess, "CREATE_NO_WINDOW", 0)
    subprocess.Popen([str(VS_PY), "-u", str(VS_RES / "backend/main.py")], cwd=str(VS_RES),
                     stdin=subprocess.DEVNULL, stdout=open(log, "a", encoding="utf-8"), stderr=subprocess.STDOUT,
                     creationflags=flags)
    for _ in range(120):
        if pronto():
            return
        time.sleep(1)
    sys.exit(f"Il motore non risponde: guarda {log}")


# Massima qualità (William, 09/12/2026: «l'output deve essere perfetto»): 64 passi di diffusione (il massimo di
# VoxCPM2, come il profilo «max» di Voice Studio; senza parametro l'API ne usa 16).
# Qualità audio (William, 09/12/2026), come le chiama Voice Studio: generazione completa = «Originale»
# (wav_bits 32, virgola mobile); ritocchi = blocco già generato e rifatto (parole corrette o --solo-blocchi) = «Per il montaggio» (24 bit).
# Filtro: quello di Voice Studio («lascia sistemare la voce a Voice Studio»): «broadcast» = Bilancia il volume
# (passa-alto 80 Hz, livellatore, EQ, limitatore, taglio dei bordi). Mai «raw».
# Impostazioni di Voice Studio scelte da William (screenshot del 09/12/2026), passate tutte in modo esplicito
# con i nomi che usa l'interfaccia stessa (frontend: n.append(...)):
#   Rifinitura della voce 64 → num_step · Bilancia il volume ON → effect_preset broadcast
#   Rimuovi rumore dal riferimento ON → denoise · Rifinisci l'audio generato ON → postprocess_output
#   Intervallo tra i paragrafi 0 ms · Taglia i silenzi del motore OFF · Durata automatica (nessun duration)
#   Influenza del prompt 2.0 → guidance_scale · Momento del perfezionamento 0.10 → t_shift
#   Variazione dell'ordine di campionamento 5.0 → position_temperature · Variazione del suono 0.0 → class_temperature
#   Equilibrio tra struttura e dettaglio 5.0 → layer_penalty_factor · Velocità 1.0 (--velocita)
QUALITA = {"num_step": 64, "effect_preset": "broadcast", "denoise": "true", "postprocess_output": "true",
           "paragraph_gap_ms": 0, "trim_engine_silence": "false", "guidance_scale": 2.0, "t_shift": 0.1,
           "position_temperature": 5.0, "class_temperature": 0.0, "layer_penalty_factor": 5.0}
BIT_ORIGINALE, BIT_MONTAGGIO = 32, 24


def genera(testo: str, seed: int, profilo: str, uscita: Path, velocita: float = 1.0, bit: int = BIT_ORIGINALE) -> dict:
    t0 = time.time()
    h = uscita.with_suffix(".h")
    r = subprocess.run(["curl", "-s", "-f", "-D", str(h), "-o", str(uscita), "-X", "POST", API + "/generate",
                        "--form-string", f"text={testo}",  # --form-string: «;», «@» e «<» nel testo restano testo, non opzioni di curl
                        "-F", f"profile_id={profilo}", "-F", "language=Italian",
                        "-F", f"seed={seed}", "-F", f"speed={velocita}",
                        "-F", f"wav_bits={bit}", *[x for k, v in QUALITA.items() for x in ("-F", f"{k}={v}")]], capture_output=True, text=True)
    if r.returncode or not uscita.exists():
        sys.exit(f"Generazione fallita (curl {r.returncode}): {r.stderr}")
    info = {k.lower(): v.strip() for k, v in (l.split(":", 1) for l in h.read_text().splitlines() if ":" in l)}
    h.unlink()
    return {"secondi": round(time.time() - t0, 1), "durata": float(info.get("x-audio-duration", 0) or 0)}


def trascrivi(wav: Path) -> tuple[str, Path]:
    w16 = wav.with_name(wav.stem + "-16k.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-ar", "16000", "-ac", "1", str(w16)], check=True)
    base = wav.with_suffix("")
    subprocess.run([str(WHISPER), "-m", str(MODEL), "-f", str(w16), "-l", "it", "-ojf", "-ml", "1", "-sow",
                    "-of", str(base)], check=True, capture_output=True)
    w16.unlink()
    j = json.load(open(str(base) + ".json", encoding="utf-8"))
    testo = "".join(s["text"] for s in j["transcription"] if not s["text"].strip().startswith("[_"))
    return testo.strip(), Path(str(base) + ".json")


def misura(wav: Path) -> dict:
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(wav), "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True)
    i = re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr)
    p = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r.stderr)
    d = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(wav)],
                       capture_output=True, text=True).stdout.strip()
    return {"lufs": float(i[-1]) if i else None, "true_peak": float(p[-1]) if p else None, "durata": float(d or 0)}


# ---------------------------------------------------------------- principale
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cartella", type=Path)
    ap.add_argument("--tentativi", type=int, default=3)
    ap.add_argument("--profilo", default=PROFILO)
    ap.add_argument("--solo-blocchi", default="", help="numeri dei blocchi da rigenerare comunque (1,3)")
    ap.add_argument("--senza-montaggio", action="store_true")
    ap.add_argument("--velocita", type=float, default=1.0, help="speed di Voice Studio (1 = normale)")
    a = ap.parse_args()

    cart = a.cartella.resolve()
    sorgente = cart / "voce-studio.txt"
    blocchi = [b.strip() for b in re.split(r"\n\s*\n", sorgente.read_text(encoding="utf-8")) if b.strip()]
    quadre = [(i + 1, m.group()) for i, b in enumerate(blocchi) for m in TAG.finditer(b)]
    if quadre:
        sys.exit("Parole tra parentesi quadre nel testo (non si usano più, regola di William del 09/12/2026): "
                 + ", ".join(f"blocco {i}: «{t}»" for i, t in quadre))
    cifre = [(i + 1, m.group()) for i, b in enumerate(blocchi) for m in re.finditer(r"\d+", TAG.sub("", b))]
    if cifre:
        sys.exit("Numeri in cifre nel testo (vanno scritti in lettere): " + ", ".join(f"blocco {i}: «{c}»" for i, c in cifre))

    # copione per voce_montaggio: stesso testo, senza tag di tono ma con le [PAUSA x]
    copione = cart / "copione.txt"
    copione.write_text("\n\n".join(re.sub(r"[ \t]{2,}", " ", TAG.sub(lambda m: m.group() if PAUSA.fullmatch(m.group()) else " ", b)).strip()
                                    for b in blocchi) + "\n", encoding="utf-8")

    pezzi_dir = cart / "pezzi"
    pezzi_dir.mkdir(exist_ok=True)
    stato_p = cart / "pezzi.json"
    stato = json.loads(stato_p.read_text(encoding="utf-8")) if stato_p.exists() else {}
    forza = {int(x) for x in a.solo_blocchi.split(",") if x.strip()}
    tag_parole = {norm(w) for t in TAG.findall(sorgente.read_text(encoding="utf-8")) for w in t.strip("[]").split()}

    avvia_motore(cart / "motore-voicestudio.log")
    rapporto = []
    for n, testo in enumerate(blocchi, 1):
        chiave = hashlib.sha1((a.profilo + str(a.velocita) + json.dumps(QUALITA, sort_keys=True) + da_inviare(testo)).encode()).hexdigest()[:12]
        prec = stato.get(str(n))
        if prec and prec["chiave"] == chiave and n not in forza and (pezzi_dir / prec["file"]).exists():
            # ricontrollo la trascrizione salvata con il confronto attuale (senza rigenerare)
            diff, letti, _ = confronta(parole_attese(testo), parole_sentite(prec["trascrizione"]), tag_parole)
            prec.update(differenze=diff, tag_letti=letti,
                        errori=len(diff) + 3 * len(letti) + (10 if prec.get("troppo_lungo") else 0))
            print(f"Blocco {n}: invariato, tengo il seed {prec['seed']} ({len(diff)} differenze)")
            rapporto.append(prec)
            continue
        attese = parole_attese(testo)
        # ritocco = il blocco esisteva già (parole corrette o rigenerazione forzata): qualità «Per il montaggio»
        bit = BIT_MONTAGGIO if prec else BIT_ORIGINALE
        migliore = None
        for t in range(a.tentativi):
            seed = int(chiave[:6], 16) % 100000 + t * 7919
            f = pezzi_dir / f"b{n:02d}-s{seed}-{bit}bit.wav"
            print(f"Blocco {n}, tentativo {t + 1}: genero (seed {seed})…", flush=True)
            g = genera(da_inviare(testo), seed, a.profilo, f, a.velocita, bit)
            sentito, _ = trascrivi(f)
            diff, letti, _ = confronta(attese, parole_sentite(sentito), tag_parole)
            # durata fuori scala: il motore a volte allunga (silenzi, rumore). Limite: 1,5 parole/s più 2 s.
            troppo_lungo = g["durata"] > len(attese) / 1.5 + 2
            errori = len(diff) + 3 * len(letti) + (10 if troppo_lungo else 0)
            esito = {"blocco": n, "chiave": chiave, "seed": seed, "file": f.name, "durata": g["durata"],
                     "secondi_generazione": g["secondi"], "bit": bit, "trascrizione": sentito, "differenze": diff,
                     "tag_letti": letti, "troppo_lungo": troppo_lungo, "errori": errori}
            print(f"  {g['durata']:.1f} s di voce, {len(diff)} differenze, tag letti: {letti or 'nessuno'}"
                  + ("  DURATA FUORI SCALA" if troppo_lungo else ""))
            if migliore is None or errori < migliore["errori"]:
                migliore = esito
            if errori == 0:
                break
        stato[str(n)] = migliore
        stato_p.write_text(json.dumps(stato, ensure_ascii=False, indent=1), encoding="utf-8")
        rapporto.append(migliore)

    # unione dei blocchi
    lista = cart / "pezzi-lista.txt"
    lista.write_text("".join(f"file '{(pezzi_dir / r['file']).as_posix()}'\n" for r in rapporto), encoding="utf-8")
    originale = cart / "voce-originale.wav"
    # filtro concat (non il demuxer): i pezzi possono avere formati diversi (32 bit float e ritocchi a 24 bit);
    # il demuxer li leggerebbe tutti come il primo e un ritocco a 24 bit diventerebbe rumore.
    ingressi = [x for r in rapporto for x in ("-i", str(pezzi_dir / r["file"]))]
    filtro = "".join(f"[{i}:a]aformat=sample_fmts=flt:sample_rates=48000:channel_layouts=mono[a{i}];" for i in range(len(rapporto)))
    filtro += "".join(f"[a{i}]" for i in range(len(rapporto))) + f"concat=n={len(rapporto)}:v=0:a=1[out]"
    subprocess.run(["ffmpeg", "-v", "error", "-y", *ingressi, "-filter_complex", filtro, "-map", "[out]",
                    "-c:a", "pcm_f32le", str(originale)], check=True)
    finale = {"blocchi": rapporto, "originale": misura(originale)}

    if not a.senza_montaggio:
        _, parole = trascrivi(originale)
        cmd = [sys.executable, str(ROOT / "voce_montaggio.py"), str(originale), str(parole),
               str(cart / "voce-montata.wav"), str(cart / "voce-montata-edl.json")]
        if (cart / "copione.txt").exists():
            cmd += ["--copione", str(cart / "copione.txt")]
        r = subprocess.run(cmd, capture_output=True, text=True)
        finale["montaggio"] = {"esito": r.returncode, "uscita": (r.stdout + r.stderr)[-1500:]}
        if r.returncode == 0:
            m = misura(cart / "voce-montata.wav")
            _, pm = trascrivi(cart / "voce-montata.wav")
            pm.replace(cart / "voce-montata.json")
            n_parole = len(parole_attese("\n".join(blocchi)))
            m["parole_al_minuto"] = round(n_parole / m["durata"] * 60) if m["durata"] else None
            finale["montata"] = m

    (cart / "rapporto-voce.json").write_text(json.dumps(finale, ensure_ascii=False, indent=1), encoding="utf-8")
    righe = ["# Rapporto voce (Voice Studio, «Voce Video»)", ""]
    for r in rapporto:
        stato_b = "ok" if r["errori"] == 0 else (f"{len(r['differenze'])} differenze, tag letti {r['tag_letti'] or '—'}"
                                                 + (", durata fuori scala" if r.get("troppo_lungo") else ""))
        righe.append(f"- Blocco {r['blocco']}: {r['durata']:.1f} s, seed {r['seed']}, {stato_b}")
        for d in r["differenze"]:
            righe.append(f"  - atteso «{d['atteso']}» → sentito «{d['sentito']}»")
    if "montata" in finale:
        m = finale["montata"]
        righe += ["", f"Voce montata: {m['durata']:.1f} s, {m['lufs']} LUFS, picco {m['true_peak']} dBFS, {m['parole_al_minuto']} parole/min."]
    elif "montaggio" in finale:
        righe += ["", "MONTAGGIO NON RIUSCITO:", "```", finale["montaggio"]["uscita"], "```"]
    (cart / "rapporto-voce.md").write_text("\n".join(righe) + "\n", encoding="utf-8")
    print("\n".join(righe))
    ok = all(r["errori"] == 0 for r in rapporto) and finale.get("montaggio", {"esito": 0})["esito"] == 0
    sys.exit(0 if ok else 2)


if __name__ == "__main__":
    main()
