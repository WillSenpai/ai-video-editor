"""Volume dinamico della musica (PIANO-MUSICA.md punto 5, 08/12/2026).

1. trova(): riconosce da solo i momenti di spinta dalla voce montata di William, frase per frase:
   energia (RMS), intonazione (F0 mediana con librosa.pyin) e velocità, confrontate con la media
   del video stesso (z-score). Spinta = energia e intonazione insieme sopra soglia, oppure frase che
   apre un capitolo dopo una pausa lunga. Climax = spinta più forte nell'ultimo terzo.
2. curva(): curva del volume della musica in dB rispetto al livello base:
   0 dB sotto la voce, +respiro nelle pause, +spinta (max +3 dB) sui momenti, vuoto prima del climax,
   +senzaVoce dove la voce manca a lungo.
3. livello_base(): guadagno da dare al brano perché nella banda del parlato (1-4 kHz) stia
   distanzaVoceDb sotto la voce: un'orchestra piena e un piano scarno finiscono ugualmente «sotto».
4. automazione(): la curva nel formato data-automation di HyperFrames (volume lineare, tempi del clip).

Le soglie stanno in config/momenti-musica.json (AUDIOSYS_MOMENTI per i test) e le corregge
apprendimento.correggi_regola().
"""
from __future__ import annotations

import os
import re
from pathlib import Path

import numpy as np

from . import core

SR_VOCE = 16000
HOP = 320            # 20 ms
FINE_FRASE = re.compile(r"[.!?…:;]$")


# ---------------------------------------------------------------- regole
def percorso_regole() -> Path:
    return Path(os.environ.get("AUDIOSYS_MOMENTI", core.CONFIG / "momenti-musica.json"))


def regole_doc() -> dict:
    return core.read_json(percorso_regole())


def valori(doc: dict | None = None) -> dict:
    doc = doc or regole_doc()
    return {k: float(v["valore"]) for k, v in doc["regole"].items()}


# ---------------------------------------------------------------- parole e frasi
def parole_norm(parole: list[dict]) -> list[dict]:
    out = []
    for w in parole:
        t = w.get("t") or w.get("testo") or w.get("word") or w.get("text") or ""
        a = w.get("start", w.get("a"))
        b = w.get("end", w.get("b"))
        if a is not None and b is not None:
            out.append({"t": str(t).strip(), "a": float(a), "b": float(b)})
    out.sort(key=lambda w: w["a"])
    return out


def frasi(parole: list[dict], gap: float = 0.35) -> list[dict]:
    """Raggruppa le parole in frasi: si spezza su una pausa >= gap o su punteggiatura finale."""
    out, cur = [], []
    for w in parole_norm(parole):
        if cur and (w["a"] - cur[-1]["b"] >= gap or FINE_FRASE.search(cur[-1]["t"])):
            out.append(cur)
            cur = []
        cur.append(w)
    if cur:
        out.append(cur)
    return [{"a": f[0]["a"], "b": f[-1]["b"], "testo": " ".join(w["t"] for w in f), "parole": len(f)} for f in out]


# ---------------------------------------------------------------- misure
def _f0(y: np.ndarray) -> np.ndarray:
    import librosa
    f0, voiced, _ = librosa.pyin(y, fmin=65, fmax=500, sr=SR_VOCE, frame_length=1024, hop_length=HOP)
    f0 = np.where(voiced, f0, np.nan)
    return 12 * np.log2(f0 / 110.0)          # semitoni sopra La2: confrontabile tra voci


def misura(voce: Path, fr: list[dict]) -> list[dict]:
    y = core.decode(voce, SR_VOCE, mono=True).astype(np.float32)
    st = _f0(y)
    out = []
    for f in fr:
        s, e = int(f["a"] * SR_VOCE), max(int(f["b"] * SR_VOCE), int(f["a"] * SR_VOCE) + 1)
        seg = y[s:e]
        rms = float(20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-9)) if seg.size else -90.0
        p = st[s // HOP: max(e // HOP, s // HOP + 1)]
        p = p[~np.isnan(p)]
        dur = max(f["b"] - f["a"], 0.05)
        out.append({**f, "energiaDb": round(rms, 2),
                    "intonazioneSt": round(float(np.median(p)), 2) if p.size >= 3 else None,
                    "paroleAlMinuto": round(60 * f["parole"] / dur, 1)})
    return out


def _z(vals: list) -> list:
    a = np.array([np.nan if v is None else v for v in vals], dtype=float)
    m, s = np.nanmean(a), np.nanstd(a)
    return [None if np.isnan(x) or s < 1e-6 else round(float((x - m) / s), 3) for x in a]


# ---------------------------------------------------------------- riconoscimento
def scegli(fr: list[dict], r: dict, durata: float, capitoli: list[float] = ()) -> list[dict]:
    """Dalle frasi misurate (con zEnergia, zIntonazione) sceglie spinte e climax rispettando i limiti."""
    cand = []
    for i, f in enumerate(fr):
        ze, zp = f.get("zEnergia"), f.get("zIntonazione")
        pausa = f["a"] - fr[i - 1]["b"] if i else f["a"]
        apre = any(abs(f["a"] - c) <= 0.6 for c in capitoli) and pausa >= r["pausaCapitoloS"]
        forte = ze is not None and zp is not None and ze >= r["zEnergia"] and zp >= r["zIntonazione"]
        if f["a"] < r["inizioLiberoS"] or not (forte or apre):
            continue
        cand.append({**f, "motivo": "energia e intonazione alte" if forte else "apre un capitolo dopo una pausa",
                     "forza": round((ze or 0) + (zp or 0), 3)})
    # climax: la frase più forte nell'ultimo terzo (anche se non supera le soglie, purché sopra la media)
    terzo = durata * 2 / 3
    pool = [c for c in cand if c["a"] >= terzo] or [
        {**f, "motivo": "frase più forte dell'ultimo terzo", "forza": round((f.get("zEnergia") or 0) + (f.get("zIntonazione") or 0), 3)}
        for f in fr if f["a"] >= terzo and (f.get("zEnergia") or 0) + (f.get("zIntonazione") or 0) > 0]
    climax = max(pool, key=lambda c: c["forza"]) if pool else None
    scelti = [{**climax, "tipo": "climax"}] if climax else []
    for c in sorted(cand, key=lambda c: -c["forza"]):
        if climax and abs(c["a"] - climax["a"]) < 1e-6:
            continue
        if all(abs(c["a"] - s["a"]) >= r["gapSpinteS"] for s in scelti):
            scelti.append({**c, "tipo": "spinta"})
    return sorted(scelti, key=lambda m: m["a"])


def trova(voce: Path, parole: list[dict], durata: float | None = None, capitoli: list[float] = (),
          doc: dict | None = None) -> dict:
    r = valori(doc)
    fr = misura(Path(voce), frasi(parole))
    for f, ze, zp in zip(fr, _z([f["energiaDb"] for f in fr]), _z([f["intonazioneSt"] for f in fr])):
        f["zEnergia"], f["zIntonazione"] = ze, zp
    durata = durata or (fr[-1]["b"] if fr else 0.0)
    return {"regole": r, "durata": durata, "frasi": fr, "momenti": scegli(fr, r, durata, list(capitoli))}


# ---------------------------------------------------------------- curva
def finestre_voce(parole: list[dict], unisci: float = 0.0) -> list[list[float]]:
    out = []
    for w in parole_norm(parole):
        if out and w["a"] - out[-1][1] <= unisci:
            out[-1][1] = max(out[-1][1], w["b"])
        else:
            out.append([w["a"], w["b"]])
    return out


def curva(momenti: list[dict], parole: list[dict], durata: float, r: dict | None = None, passo: float = 0.05) -> list[dict]:
    """Curva in dB rispetto al livello base, campionata ogni `passo` e poi semplificata."""
    r = r or valori()
    t = np.arange(0, durata + passo, passo)
    g = np.zeros_like(t)
    voce = finestre_voce(parole, unisci=r["pausaRespiroS"] - 1e-3)
    parla = np.zeros_like(t, dtype=bool)
    for a, b in voce:
        parla |= (t >= a) & (t <= b)
    # pause: respiro (pausa breve) o parte senza voce (pausa lunga); rampe di 0,15 s / 0,4 s
    bordi = [(0.0, voce[0][0])] if voce else [(0.0, durata)]
    bordi += [(voce[i][1], voce[i + 1][0]) for i in range(len(voce) - 1)]
    bordi += [(voce[-1][1], durata)] if voce else []
    for a, b in bordi:
        lung = b - a
        if lung < r["pausaRespiroS"]:
            continue
        alto = r["senzaVoceDb"] if lung >= r["senzaVoceS"] else r["respiroDb"]
        rampa = 0.4 if lung >= r["senzaVoceS"] else 0.15
        su = np.clip((t - a) / rampa, 0, 1) * np.clip((b - t) / rampa, 0, 1)
        g = np.maximum(g, alto * su * ((t >= a) & (t <= b)))
    # spinte: salita prima della frase, tenuta, discesa di 1 s; sotto la voce al massimo spintaDb
    for m in momenti:
        a0, a, b = m["a"] - r["rampaSpintaS"], m["a"], m["b"]
        sp = np.where(t < a, np.clip((t - a0) / max(r["rampaSpintaS"], 1e-3), 0, 1),
                      np.where(t <= b, 1.0, np.clip(1 - (t - b) / 1.0, 0, 1)))
        g = np.maximum(g, r["spintaDb"] * sp)
        if m.get("tipo") == "climax":
            v0 = a - r["vuotoS"]
            vuoto = (t >= v0) & (t < a - 0.02)
            g = np.where(vuoto, r["vuotoDb"], g)
    g = np.where(parla, np.minimum(g, r["spintaDb"]), g)   # sotto la voce mai oltre +spintaDb
    return semplifica([{"t": round(float(x), 3), "db": round(float(y), 2)} for x, y in zip(t, g)])


def semplifica(punti: list[dict], tol: float = 0.05) -> list[dict]:
    """Toglie i punti allineati (interpolazione lineare entro tol dB)."""
    if len(punti) <= 2:
        return punti
    out = [punti[0]]
    for i in range(1, len(punti) - 1):
        p0, p1, p2 = out[-1], punti[i], punti[i + 1]
        if p2["t"] == p0["t"]:
            continue
        atteso = p0["db"] + (p2["db"] - p0["db"]) * (p1["t"] - p0["t"]) / (p2["t"] - p0["t"])
        if abs(atteso - p1["db"]) > tol:
            out.append(p1)
    out.append(punti[-1])
    return out


def db_a(punti: list[dict], t: float) -> float:
    ts = [p["t"] for p in punti]
    return float(np.interp(t, ts, [p["db"] for p in punti]))


# ---------------------------------------------------------------- livelli e automazione
def banda_db(path: Path, finestre: list[list[float]] | None = None, lo: float = 1000, hi: float = 4000,
             inizio: float = 0.0, durata: float | None = None) -> float:
    """Livello medio (dB) nella banda del parlato, solo dentro le finestre indicate (tempi del file)."""
    y = core.decode(path, SR_VOCE, mono=True).astype(np.float32)
    s0 = int(inizio * SR_VOCE)
    y = y[s0: s0 + int(durata * SR_VOCE)] if durata else y[s0:]
    n = 1024
    if y.size < n:
        return -90.0
    frames = np.lib.stride_tricks.sliding_window_view(y, n)[::HOP]
    spec = np.abs(np.fft.rfft(frames * np.hanning(n), axis=1)) ** 2
    f = np.fft.rfftfreq(n, 1 / SR_VOCE)
    e = spec[:, (f >= lo) & (f <= hi)].sum(axis=1)
    tt = np.arange(len(e)) * HOP / SR_VOCE
    if finestre:
        m = np.zeros(len(e), bool)
        for a, b in finestre:
            m |= (tt >= a - inizio) & (tt <= b - inizio)
        e = e[m] if m.any() else e
    e = e[e > 0]
    return float(10 * np.log10(np.mean(e))) if e.size else -90.0


def livello_base(voce: Path, parole: list[dict], musica: Path, inizio: float = 0.0, durata: float | None = None,
                 r: dict | None = None) -> dict:
    """Guadagno (dB) da dare al brano perché stia distanzaVoceDb sotto la voce nella banda del parlato."""
    r = r or valori()
    v = banda_db(voce, finestre_voce(parole))
    m = banda_db(musica, None, inizio=inizio, durata=durata)
    g = v - r["distanzaVoceDb"] - m
    return {"voceBandaDb": round(v, 2), "musicaBandaDb": round(m, 2), "guadagnoDb": round(g, 2),
            "distanzaVoceDb": r["distanzaVoceDb"]}


def automazione(punti: list[dict], guadagno_db: float = 0.0, inizio_clip: float = 0.0, fine_clip: float | None = None) -> dict:
    """data-automation di HyperFrames: volume lineare, tempi relativi all'inizio del clip."""
    pts = [p for p in punti if p["t"] >= inizio_clip and (fine_clip is None or p["t"] <= fine_clip)]
    ai = {"t": inizio_clip, "db": db_a(punti, inizio_clip)}
    pts = ([ai] if not pts or pts[0]["t"] > inizio_clip else []) + pts
    if fine_clip is not None and pts[-1]["t"] < fine_clip:
        pts.append({"t": fine_clip, "db": db_a(punti, fine_clip)})
    return {"version": 1, "lanes": [{"target": "volume", "points": [
        {"t": round(p["t"] - inizio_clip, 3), "v": round(10 ** ((p["db"] + guadagno_db) / 20), 4)} for p in pts]}]}


def da_automazione(auto: dict, inizio_clip: float = 0.0, guadagno_db: float = 0.0) -> list[dict]:
    """Inverso di automazione(): la curva in dB (tempi del video) da un data-automation."""
    pts = auto["lanes"][0]["points"]
    return [{"t": round(p["t"] + inizio_clip, 3), "db": round(20 * np.log10(max(p["v"], 1e-6)) - guadagno_db, 2)} for p in pts]
