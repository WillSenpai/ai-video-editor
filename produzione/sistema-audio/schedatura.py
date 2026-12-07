"""Schedatura acustica del pacchetto di William (07/12/2026).

Per ogni effetto del pacchetto aggiunge alla scheda il blocco «schedatura» (forma del suono, intensità,
attacco, coda, brillantezza, rumorosità), etichette ricavate dal nome e, se manca, l'intensità. Le etichette
servono alla ricerca: un «transition» della cartella diventa whoosh, riser, impact... a seconda di come suona.
È automatica e approssimata: gli esiti di William (audio.cmd suono) contano più della schedatura.

Uso (Python 3.11 di uv, come audio.cmd):  python schedatura.py [--prova N] [--forza]
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))
sys.path.append(str(ROOT.parent / "audio-pipeline" / ".deps"))

import numpy as np  # noqa: E402

from audiosys import core, politica, registry  # noqa: E402

VERSIONE = 1
# parole del nome → etichette canoniche (vocabolario.json → sinonimi)
DAL_NOME = [
    (r"whoosh|woosh|swoosh|swish|swipe|swoop|fly|flyby|pass|wind|air", "whoosh"),
    (r"hit|impact|punch|slam|boom|thud|bam|kick|drum|smash|crash", "impact"),
    (r"riser|rise|rising|uplift|build|tension|suspense", "riser"),
    (r"down ?lifter|drop|fall|downer", "downlifter"),
    (r"click|tick|tap|button|switch|key|mouse", "click"),
    (r"pop|bubble|blip|bloop", "pop"),
    (r"glitch|error|static|distort|digital|data|bit", "glitch"),
    (r"ding|bell|chime|notif|alert", "notification"),
    (r"sub|bass|rumble|low", "sub"),
    (r"type|typing|keyboard", "typing"),
    (r"camera|shutter|snap|flash", "camera"),
    (r"cine|trailer|braam|epic", "cinematic"),
]


def misura(x: np.ndarray, sr: int) -> dict:
    """Descrittori dell'inviluppo e dello spettro. x: mono float32."""
    n = len(x)
    dur = n / sr
    hop = max(1, int(sr * 0.01))
    frames = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2) + 1e-12) for i in range(0, max(n - hop, 1), hop)])
    env_db = 20 * np.log10(frames + 1e-9)
    top = env_db.max()
    vivo = np.where(env_db > top - 40)[0]
    inizio = vivo[0] * 0.01 if len(vivo) else 0.0
    fine = (vivo[-1] + 1) * 0.01 if len(vivo) else dur
    picco = int(np.argmax(frames)) * 0.01
    attacco = max(0.0, picco - inizio)
    coda = max(0.0, fine - picco)
    utile = max(fine - inizio, 0.01)
    pos_picco = (picco - inizio) / utile                       # 0 = colpo subito, 1 = cresce fino alla fine
    # spettro medio sulla parte udibile
    seg = x[int(inizio * sr):int(fine * sr)] if fine > inizio else x
    seg = seg[: sr * 8]
    if len(seg) < 512:
        seg = np.pad(seg, (0, 512 - len(seg)))
    win = 2048
    spec = []
    for i in range(0, len(seg) - win + 1, win // 2):
        spec.append(np.abs(np.fft.rfft(seg[i:i + win] * np.hanning(win))))
    if not spec:
        spec = [np.abs(np.fft.rfft(np.pad(seg, (0, max(0, win - len(seg))))[:win] * np.hanning(win)))]
    S = np.mean(spec, axis=0) + 1e-12
    f = np.fft.rfftfreq(win, 1 / sr)
    centroide = float(np.sum(f * S) / np.sum(S))
    piattezza = float(np.exp(np.mean(np.log(S))) / np.mean(S))      # 0 tonale … 1 rumore
    bassi = float(np.sum(S[f < 150]) / np.sum(S))
    rms = float(np.sqrt(np.mean(seg ** 2)) + 1e-12)
    return {"durataUtile": round(utile, 3), "attaccoS": round(attacco, 3), "codaS": round(coda, 3),
            "posizionePicco": round(pos_picco, 2), "brillantezzaHz": round(centroide), "rumorosita": round(piattezza, 3),
            "quotaBassi": round(bassi, 3), "rmsDb": round(20 * np.log10(rms), 1)}


def forma(m: dict) -> str:
    d, att, pp = m["durataUtile"], m["attaccoS"], m["posizionePicco"]
    if d < 0.35:
        return "click"
    if d > 6 and 0.2 < pp < 0.8 and att > 1.0:
        return "ambiente"
    if pp > 0.7 and d >= 1.2:
        return "riser"
    if att < 0.04:
        return "impact" if m["quotaBassi"] > 0.08 or m["codaS"] > 0.6 else "pop"
    if 0.08 <= att <= 1.2 and (m["rumorosita"] > 0.03 or m["quotaBassi"] > 0.3):
        return "whoosh"
    if m["rumorosita"] < 0.01 and m["quotaBassi"] < 0.3:
        return "tonale"
    return "impact" if att < 0.12 else "whoosh"


def intensita(m: dict, lufs: float | None) -> str:
    forte = (lufs if lufs is not None else m["rmsDb"] + 3)
    pesante = m["quotaBassi"] > 0.2 and m["durataUtile"] > 1.0
    if forte > -13 or (pesante and forte > -18):
        return "high"
    if forte < -23 and not pesante:
        return "low"
    return "medium"


def dal_nome(card: dict) -> list[str]:
    testo = " ".join([card.get("title", ""), (card.get("source") or {}).get("path", "")]).lower()
    testo = re.sub(r"[_\-\.]", " ", testo)
    return sorted({tag for pat, tag in DAL_NOME if re.search(r"(?<![a-z])(" + pat + r")", testo)})


def main():
    forza = "--forza" in sys.argv
    prova = int(sys.argv[sys.argv.index("--prova") + 1]) if "--prova" in sys.argv else None
    pol = politica.politica()
    carte = [c for c in registry.all_cards() if c["type"] == "sfx" and not politica.fuori_pacchetto(c, pol)]
    fatte = 0
    from collections import Counter
    forme, intens = Counter(), Counter()
    for c in carte:
        if prova is not None and fatte >= prova:
            break
        if not forza and (c.get("schedatura") or {}).get("versione") == VERSIONE:
            continue
        sr = core.SR
        x = core.decode(registry.store_path(c), sr)
        m = misura(np.asarray(x, dtype=np.float32), sr)
        lufs = ((c.get("analysis") or {}).get("technical") or {}).get("integratedLufs")
        fo, inn, nome = forma(m), intensita(m, lufs), dal_nome(c)
        # quando l'analisi non decide (tonale) e il nome dice chiaramente il tipo, vale il nome
        for t in ("whoosh", "riser", "impact", "glitch", "click", "pop"):
            if fo == "tonale" and t in nome:
                fo = t
                break
        # la cartella «230 mixed sound effcts» è fatta di spezzoni di cultura pop (Bruh, Among Us, One Piece,
        # Minecraft...): senza un'altra funzione valgono come meme, quindi seguono il criterio del tono
        meme_cartella = (c.get("source") or {}).get("path", "").startswith("230 mixed") and not c.get("functions")
        if meme_cartella:
            c["functions"] = ["meme"]
        c["schedatura"] = {"versione": VERSIONE, "memeDallaCartella": meme_cartella, "automatica": True, "forma": fo, "intensita": inn,
                           "etichetteDalNome": nome, **m}
        if not c.get("intensity"):
            c["intensity"] = inn
        # la cartella del pacchetto conta più della forma misurata: la forma diventa etichetta solo dove la
        # cartella è generica (transition, meme, nessuna) o concorda con essa
        base = set(c.get("schedatura_tagsOriginali") or c.get("tags") or [])
        c["schedatura_tagsOriginali"] = sorted(base)
        funzioni = set(c.get("functions") or [])
        concorda = {"impact": {"impact"}, "ui": {"click", "pop"}, "build-up": {"riser"}, "tension": {"riser"},
                    "ambience": {"ambiente"}, "glitch": {"glitch"}, "camera": {"click"}}
        aggiungi = set(nome)
        generica = not funzioni - {"transition", "meme"}
        nome_tipi = set(nome) - {"cinematic", "sub", "camera"}
        if (generica and (not nome_tipi or fo in nome_tipi)) or any(fo in concorda.get(f, set()) for f in funzioni):
            aggiungi.add(fo)
        c["schedatura"]["formaComeEtichetta"] = fo in aggiungi
        c["tags"] = sorted(base | aggiungi)
        registry.save_card(c)
        forme[fo] += 1
        intens[inn] += 1
        fatte += 1
        if fatte % 100 == 0:
            print(fatte, "…", flush=True)
    print({"schedati": fatte, "forme": dict(forme), "intensita": dict(intens)})


if __name__ == "__main__":
    main()
