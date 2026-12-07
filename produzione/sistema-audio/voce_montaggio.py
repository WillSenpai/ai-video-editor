"""Montaggio della voce: toglie le pause e le ripetizioni, poi verifica che non ne resti nessuna (controllo ferreo).

Uso:
  python voce_montaggio.py <voce.wav> <parole.json> <uscita.wav> <edl.json> [--pausa-max 0.20] [--pausa-tenuta 0.10] [--copione testo.txt]

<parole.json>: trascrizione whisper.cpp (-ojf -ml 1) della STESSA voce, tempi in secondi della voce.
Regole (William, 25/11/2026):
- nessuna pausa interna (silenzio, respiro o esitazione sotto --soglia-db dal parlato) più lunga di --pausa-max: ogni silenzio più lungo viene accorciato a --pausa-tenuta;
- nessuna ripetizione: se una sequenza di 1-4 parole si ripete subito dopo, si tiene solo l'ultima;
  con --copione restano le ripetizioni scritte nel testo letto («fermi fermi»), che sono volute (aggiunto il 01/12/2026 per Elmer);
- silenzio iniziale ridotto a 0,05 s, finale a 0,30 s; giunte con dissolvenza di 8 ms;
- pause volute (02/12/2026): nel copione si scrive «[PAUSA 1,5]» (secondi) tra due parole; lì il silenzio resta lungo
  esattamente così: se la voce ha fatto una pausa più lunga viene accorciata, se è più corta o manca viene allungata con silenzio.
  Le parole prima e dopo il segno si cercano nella trascrizione: se non si trovano il programma si ferma;
- dopo il montaggio il file viene rimisurato: se resta una pausa non voluta o una ripetizione il programma esce con errore.
L'originale non viene toccato. edl.json contiene i tratti tenuti: [inizio_originale, fine_originale, inizio_nuovo].
"""
import argparse, json, re, subprocess, sys, unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path.append(str(ROOT.parent / "audio-pipeline" / ".deps"))
import numpy as np
import soundfile as sf

WHISPER = Path.home() / ".local/whisper/cuda/Release/whisper-cli.exe"
MODEL = Path.home() / ".cache/eyes/models/ggml-large-v3-turbo-q5_0.bin"
FR = 0.01


def norm(w):
    return re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", w.lower()).encode("ascii", "ignore").decode())


def words_of(path):
    d = json.load(open(path, encoding="utf-8"))
    out = []
    for s in d["transcription"]:
        t = s["text"].strip()
        if t and not t.startswith("[_"):
            out.append({"t": t, "n": norm(t), "s": s["offsets"]["from"] / 1000, "e": s["offsets"]["to"] / 1000})
    return [w for w in out if w["n"]]


def silences(x, sr, min_len, rel=28.0):
    n = int(len(x) / (sr * FR))
    hop = int(sr * FR)
    r = 20 * np.log10(np.sqrt((x[:n * hop].reshape(n, hop) ** 2).mean(1)) + 1e-9)
    thr = max(np.percentile(r, 90) - rel, -60)   # respiri ed esitazioni contano come pausa
    quiet = r < thr
    runs, i = [], 0
    while i < n:
        if quiet[i]:
            j = i
            while j < n and quiet[j]:
                j += 1
            if (j - i) * FR >= min_len:
                runs.append([i * FR, j * FR])
            i = j
        else:
            i += 1
    return runs, thr


PAUSA_RE = re.compile(r"\[\s*PAUSA\s*([0-9]+(?:[.,][0-9]+)?)\s*s?\s*\]", re.I)


def copione_parole(path):
    """Parole del copione (normalizzate) e pause volute: lista di (indice della parola prima del segno, secondi).
    Gli altri tag fra parentesi quadre ([confident], [chuckles]…) non sono parole e si ignorano."""
    if not path:
        return [], []
    parole, pause = [], []
    for pezzo in re.split(r"(\[[^\]]*\])", open(path, encoding="utf-8").read()):
        if pezzo.startswith("["):
            m = PAUSA_RE.fullmatch(pezzo)
            if m and parole:
                pause.append((len(parole) - 1, float(m.group(1).replace(",", "."))))
            continue
        parole += [n for n in (norm(t) for t in re.split(r"\s+", pezzo)) if n]
    return parole, pause


def allinea(a, b):
    """Allineamento per sottosequenza comune più lunga: indice in b di ogni parola di a (None se non trovata)."""
    L = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(len(a) - 1, -1, -1):
        for j in range(len(b) - 1, -1, -1):
            L[i][j] = L[i + 1][j + 1] + 1 if a[i] == b[j] else max(L[i + 1][j], L[i][j + 1])
    out, i, j = [None] * len(a), 0, 0
    while i < len(a) and j < len(b):
        if a[i] == b[j]:
            out[i] = j
            i += 1
            j += 1
        elif L[i + 1][j] >= L[i][j + 1]:
            i += 1
        else:
            j += 1
    return out


def punti_pausa(cop, pause, words):
    """Per ogni pausa voluta: (fine della parola prima, inizio della parola dopo, secondi, testo) nei tempi della voce."""
    if not pause:
        return []
    idx = allinea(cop, [w["n"] for w in words])
    out = []
    for k, sec in pause:
        if k + 1 >= len(cop) or idx[k] is None or idx[k + 1] is None:
            raise SystemExit(f"PAUSA voluta dopo «{cop[k]}»: parole non trovate nella trascrizione, controlla copione e voce")
        w0, w1 = words[idx[k]], words[idx[k + 1]]
        out.append((w0["e"], w1["s"], sec, f"{w0['t']} [PAUSA {sec:g}] {w1['t']}"))
    return out


def volute_dal_copione(path):
    """Ripetizioni scritte nel copione («fermi fermi», «piccolo piccolo»): sono volute e non vanno tagliate."""
    if not path:
        return set()
    w = copione_parole(path)[0]
    return {tuple(w[i:i + 2 * n]) for n in (1, 2, 3, 4) for i in range(len(w) - 2 * n + 1) if w[i:i + n] == w[i + n:i + 2 * n]}


def repetitions(words, volute=frozenset(), tenute=None):
    """Sequenze di 1-4 parole ripetute subito dopo: restituisce i tratti [inizio, fine) della prima copia.
    Le ripetizioni presenti nel copione (volute) restano e, se serve, vengono annotate in «tenute»."""
    cuts, i = [], 0
    while i < len(words):
        found = False
        for n in (4, 3, 2, 1):
            a, b = words[i:i + n], words[i + n:i + 2 * n]
            if len(b) == n and [w["n"] for w in a] == [w["n"] for w in b]:
                if n == 1 and len(a[0]["n"]) <= 1:     # «e e», «a a»: di solito errori del trascrittore, non balbettii
                    continue
                if tuple(w["n"] for w in a + b) in volute:
                    if tenute is not None:
                        tenute.append(" ".join(w["t"] for w in a + b))
                    i += 2 * n
                    found = True
                    break
                cuts.append({"da": a[0]["s"], "a": b[0]["s"], "parole": " ".join(w["t"] for w in a)})
                i += n
                found = True
                break
        if not found:
            i += 1
    return cuts


def transcribe(wav, out_base):
    tmp16 = Path(str(out_base) + "_16k.wav")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(wav), "-ac", "1", "-ar", "16000", str(tmp16)], check=True)
    subprocess.run([str(WHISPER), "-m", str(MODEL), "-f", str(tmp16), "-l", "it", "-ojf", "-ml", "1", "-sow", "-of", str(out_base)],
                   check=True, capture_output=True)
    tmp16.unlink(missing_ok=True)
    return Path(str(out_base) + ".json")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("voce", type=Path)
    ap.add_argument("parole", type=Path)
    ap.add_argument("uscita", type=Path)
    ap.add_argument("edl", type=Path)
    ap.add_argument("--pausa-max", type=float, default=0.18)
    ap.add_argument("--soglia-db", type=float, default=28.0, help="dB sotto il parlato (p90) sotto cui il suono è pausa")
    ap.add_argument("--pausa-tenuta", type=float, default=0.10)
    ap.add_argument("--copione", type=Path, help="testo letto: le ripetizioni scritte nel copione sono volute e restano")
    a = ap.parse_args()
    volute = volute_dal_copione(a.copione)
    cop, pause = copione_parole(a.copione)
    x, sr = sf.read(a.voce, dtype="float32")
    if x.ndim > 1:
        x = x.mean(1)
    dur = len(x) / sr
    words = words_of(a.parole)
    # 1) tratti da togliere: ripetizioni (prima copia) e la parte in eccesso di ogni pausa
    tenute = []
    rip = repetitions(words, volute, tenute)
    togli = [[c["da"], c["a"]] for c in rip]
    sil, thr = silences(x, sr, a.pausa_max, a.soglia_db)
    half = a.pausa_tenuta / 2
    # pause volute: il silenzio più lungo vicino al segno resta lungo «sec» (accorciato o allungato); se non c'è si inserisce
    inserisci, volute_fatte, usati = [], [], set()
    corti, _ = silences(x, sr, 0.03, a.soglia_db)
    for e0, s1, sec, testo in punti_pausa(cop, pause, words):
        vicini = [t for t in corti if t[1] > e0 - 0.25 and t[0] < s1 + 0.25]
        s, e = max(vicini, key=lambda t: t[1] - t[0]) if vicini else ((e0 + s1) / 2,) * 2
        usati |= {tuple(t) for t in sil if t[0] < e and t[1] > s}
        if e - s > sec:
            togli.append([s + sec / 2, e - sec / 2])
            volute_fatte.append({"punto": testo, "secondi": sec, "originale": round(e - s, 3), "modo": "accorciata", "rif": s + sec / 2})
        else:
            m = (s + e) / 2
            inserisci.append([m, sec - (e - s)])
            volute_fatte.append({"punto": testo, "secondi": sec, "originale": round(e - s, 3), "modo": "allungata", "rif": m})
    for s, e in sil:
        if (s, e) in usati:
            continue
        if s <= 0.02:                                   # silenzio iniziale
            togli.append([0.0, max(0.0, e - 0.05)])
        elif e >= dur - 0.02:                           # silenzio finale
            togli.append([s + 0.30, dur])
        else:
            togli.append([s + half, e - half])
    togli = sorted([t for t in togli if t[1] - t[0] > 0.005])
    merged = []
    for t in togli:
        if merged and t[0] <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], t[1])
        else:
            merged.append(list(t))
    # 2) tratti da tenere e montaggio con dissolvenze brevi
    keep, cur = [], 0.0
    for s, e in merged:
        if s > cur:
            keep.append([cur, s])
        cur = max(cur, e)
    if cur < dur:
        keep.append([cur, dur])
    # una pausa da allungare divide il tratto che la contiene: dopo la prima metà si aggiunge silenzio
    dopo = {}
    for m, add in inserisci:
        for k, (s, e) in enumerate(keep):
            if s < m < e:
                keep[k:k + 1] = [[s, m], [m, e]]
                dopo[round(m, 6)] = add
                break
    if len(dopo) != len(inserisci):
        raise SystemExit("una PAUSA voluta cade in un tratto tagliato (ripetizione?): controlla copione e voce")
    xf = int(0.008 * sr)
    out, edl, pos = np.zeros(0, dtype=np.float32), [], 0.0
    for s, e in keep:
        seg = x[int(s * sr):int(e * sr)].copy()
        if len(seg) <= 2 * xf:
            continue
        ramp = np.sin(np.linspace(0, np.pi / 2, xf)) ** 2
        seg[:xf] *= ramp
        seg[-xf:] *= ramp[::-1]
        edl.append([round(s, 4), round(e, 4), round(pos, 4)])
        if len(out) >= xf:                              # sovrapposizione: la giunta non fa «click»
            out[-xf:] += seg[:xf]
            out = np.concatenate([out, seg[xf:]])
            pos += (len(seg) - xf) / sr
        else:
            out = np.concatenate([out, seg])
            pos += len(seg) / sr
        add = dopo.get(round(e, 6))
        if add:                                         # pausa voluta allungata con silenzio
            out = np.concatenate([out, np.zeros(int(add * sr), dtype=np.float32)])
            pos += int(add * sr) / sr
    a.uscita.parent.mkdir(parents=True, exist_ok=True)
    sf.write(a.uscita, out, sr, subtype="PCM_24")
    # 3) controllo ferreo sul file montato: pause rimisurate e ripetizioni ritrascritte
    y, _ = sf.read(a.uscita, dtype="float32")
    sil2, _ = silences(y, sr, a.pausa_max + 0.02, a.soglia_db)
    interne = [s for s in sil2 if s[0] > 0.02 and s[1] < len(y) / sr - 0.02]
    # una pausa voluta è ammessa nel punto giusto e fino alla durata chiesta (+0,15 s)
    def nuovo(t):
        for s0, e0, p0 in edl:
            if s0 - 0.01 <= t <= e0 + 0.01:
                return p0 + min(t, e0) - s0
        return None
    attese = [(nuovo(v["rif"]), v["secondi"]) for v in volute_fatte]
    voluta = lambda r: any(t is not None and r[0] - 0.3 <= t <= r[1] + 0.3 and r[1] - r[0] <= sec + 0.15 for t, sec in attese)
    interne = [r for r in interne if not voluta(r)]
    w2 = words_of(transcribe(a.uscita, a.uscita.with_suffix("")))
    rip2 = repetitions(w2, volute)
    report = {
        "durataOriginale": round(dur, 3), "durataMontata": round(len(y) / sr, 3), "risparmiati": round(dur - len(y) / sr, 3),
        "pauseAccorciate": len([s for s in sil if 0.02 < s[0] and s[1] < dur - 0.02]), "ripetizioniTolte": rip, "ripetizioniVoluteTenute": tenute,
        "pauseVolute": [{k: v for k, v in d.items() if k != "rif"} for d in volute_fatte],
        "sogliaSilenzioDb": round(float(thr), 1), "pausaMax": a.pausa_max, "sogliaRelativaDb": a.soglia_db, "pausaTenuta": a.pausa_tenuta,
        "controllo": {"pauseResidue": interne, "ripetizioniResidue": rip2, "ok": not interne and not rip2},
        "trascrizioneMontata": str(a.uscita.with_suffix(".json")),
    }
    json.dump({"tenuti": edl, "report": report}, open(a.edl, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print(json.dumps(report, ensure_ascii=False, indent=1))
    if not report["controllo"]["ok"]:
        print("CONTROLLO FALLITO: restano pause o ripetizioni", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
