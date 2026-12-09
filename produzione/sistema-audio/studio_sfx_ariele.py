"""Studio degli effetti sonori nei reel di Ariele D'Amici (richiesta di William, 08/12/2026).

Per ogni reel:
  1. separa   Demucs htdemucs: voce da una parte, resto (musica + effetti) dall'altra.
  2. eventi   attacchi che spiccano sopra il fondo musicale nel resto (onset contro mediana mobile di 3 s).
  3. confronta ogni evento con i 897 suoni del pacchetto di William:
              CLAP sul tratto d'attacco (famiglia del suono) + correlazione dello spettrogramma mel con i primi
              candidati (se è alta, è proprio quel file del pacchetto).
  4. contesto la frase della trascrizione in quel momento.
Risultati: telegram-emoji-dl/output/studio-ariele/sfx/<id>.json e riepilogo.json.

  python studio_sfx_ariele.py pacchetto            impronte d'attacco dei suoni del pacchetto (una volta)
  python studio_sfx_ariele.py analizza [--solo id ...] [--max N]
  python studio_sfx_ariele.py riepilogo
Python: uv 3.11 con PYTHONPATH="../audio-pipeline/.deps;../audio-pipeline/.deps-sep".
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import time
from pathlib import Path

import numpy as np

QUI = Path(__file__).resolve().parent
sys.path.insert(0, str(QUI))
from audiosys import core, registry, somiglianza  # noqa: E402

STUDIO = QUI.parents[1] / "telegram-emoji-dl" / "output" / "studio-ariele"
ACQ = STUDIO / "acquisizioni"
OUT = STUDIO / "sfx"
SR = 22050
PRE, POST = 0.12, 1.38          # tratto d'attacco: 0,12 s prima del picco, 1,38 s dopo
ETICHETTE = ["whoosh", "swoosh transition", "pop", "click", "ding bell", "cinematic boom impact", "riser",
             "camera shutter", "typing keyboard", "cash register", "glitch", "record scratch", "laugh track",
             "cartoon boing", "notification sound", "drum hit", "music"]


def _mel(y: np.ndarray) -> np.ndarray:
    import librosa
    m = librosa.power_to_db(librosa.feature.melspectrogram(y=y, sr=SR, n_mels=64, hop_length=256), ref=1.0)
    return m - m.mean()


def _tratto(y: np.ndarray, t: float) -> np.ndarray:
    a, b = int(max(t - PRE, 0) * SR), int((t + POST) * SR)
    seg = y[a:b]
    return np.pad(seg, (0, max(0, int((PRE + POST) * SR) - seg.size)))


def _emb(segs: list[np.ndarray]) -> np.ndarray:
    import librosa
    return somiglianza.emb_audio([librosa.resample(s, orig_sr=SR, target_sr=somiglianza.SR_CLAP) for s in segs])


def attacco(y: np.ndarray) -> float:
    """Inizio udibile del suono: primo punto oltre il 10% dell'inviluppo massimo (nei primi 4 s)."""
    env = np.sqrt(np.convolve(y[:SR * 4] ** 2, np.ones(512) / 512, "same"))
    return float(np.argmax(env > env.max() * 0.1)) / SR


# ---------------------------------------------------------------- pacchetto
def cmd_pacchetto(a):
    ids, vett, mels, nomi, cart = [], [], [], [], []
    cards = [c for c in registry.all_cards() if c.get("type") == "sfx"]
    segs = []
    for c in cards:
        y = core.decode(registry.store_path(c), SR, mono=True).astype(np.float32)
        if y.size < SR // 10:
            continue
        t = attacco(y)
        segs.append(_tratto(y, t))
        ids.append(c["assetId"]); nomi.append(c["source"]["path"]); cart.append(c["source"]["path"].split("/")[0])
    for i in range(0, len(segs), 32):
        vett.append(_emb(segs[i:i + 32]))
        print(f"{min(i + 32, len(segs))}/{len(segs)}", flush=True)
    mels = np.stack([_impronta_db(_melp(s)) for s in segs]).astype(np.float32)
    OUT.mkdir(parents=True, exist_ok=True)
    np.savez(OUT / "pacchetto.npz", ids=np.array(ids), nomi=np.array(nomi), cartelle=np.array(cart),
             vett=np.concatenate(vett), mels=mels)
    print("pacchetto:", len(ids))


# ---------------------------------------------------------------- separazione
_model = {}


def separa(src: Path) -> tuple[np.ndarray, np.ndarray]:
    """(voce, resto) mono a 22,05 kHz; cache in OUT/stems."""
    import librosa
    cache = OUT / "stems" / f"{src.stem}.npz"
    if cache.exists():
        z = np.load(cache)
        return z["voce"], z["resto"]
    import torch
    from demucs.apply import apply_model
    from demucs.pretrained import get_model
    if "m" not in _model:
        _model["m"] = get_model("htdemucs").eval()
    m = _model["m"]
    y = core.decode(src, m.samplerate, mono=False).astype(np.float32)
    y = y.T if y.ndim == 2 and y.shape[0] > y.shape[1] else y
    if y.ndim == 1:
        y = np.stack([y, y])
    x = torch.from_numpy(y)
    ref = x.mean(0)
    with torch.no_grad():
        s = apply_model(m, ((x - ref.mean()) / (ref.std() + 1e-8))[None], device="cpu", split=True, overlap=0.25)[0]
    s = s * (ref.std() + 1e-8) + ref.mean()
    nomi = m.sources
    voce = s[nomi.index("vocals")].mean(0).numpy()
    resto = sum(s[i] for i, n in enumerate(nomi) if n != "vocals").mean(0).numpy()
    voce, resto = (librosa.resample(v, orig_sr=m.samplerate, target_sr=SR).astype(np.float32) for v in (voce, resto))
    cache.parent.mkdir(parents=True, exist_ok=True)
    np.savez_compressed(cache, voce=voce, resto=resto)
    return voce, resto


# ---------------------------------------------------------------- eventi
HOP = 256
FPS = SR / HOP
W = int(0.6 * FPS)          # finestra di confronto (0,6 s)


def _melp(y: np.ndarray) -> np.ndarray:
    """Mel in potenza (lineare), 64 bande."""
    import librosa
    return librosa.feature.melspectrogram(y=y, sr=SR, n_mels=64, hop_length=HOP) + 1e-10


def _cos(a: np.ndarray, b: np.ndarray) -> float:
    a, b = a.ravel(), b.ravel()
    return float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-9))


def _impronta_db(m: np.ndarray) -> np.ndarray:
    """Spettrogramma in dB compresso e normalizzato: confrontabile tra registrazioni a livelli diversi."""
    d = 10 * np.log10(m)
    d = np.clip(d - d.max() + 60, 0, None)
    return d


def eventi(resto: np.ndarray, soglia: float = 3.0, distanza: float = 0.4, ripetizione: float = 0.85) -> tuple[list[dict], np.ndarray, int]:
    """Attacchi sopra il fondo che NON si ripetono a una o più battute di distanza (la musica si ripete,
    un effetto no). Restituisce anche il mel e il periodo di battuta, per sottrarre il fondo."""
    import librosa
    from scipy.ndimage import median_filter
    env = librosa.onset.onset_strength(y=resto, sr=SR, hop_length=HOP)
    base = median_filter(env, size=int(3 * FPS)) + 1e-6
    rapp = env / base
    db = 20 * np.log10(librosa.feature.rms(y=resto, hop_length=HOP)[0] + 1e-9)
    mel = _melp(resto)
    tempo, _ = librosa.beat.beat_track(onset_envelope=env, sr=SR, hop_length=HOP)
    P = int(round(60 / max(float(np.atleast_1d(tempo)[0]), 40) * FPS))
    lg = np.log10(mel)
    picchi = librosa.util.peak_pick(rapp, pre_max=3, post_max=3, pre_avg=10, post_avg=10, delta=0.5, wait=int(distanza * FPS))
    out = []
    for p in picchi:
        if rapp[p] < soglia or p + W >= mel.shape[1]:
            continue
        a = lg[:, p - 2:p + W]
        rip, lag = -1.0, None
        for k in (-8, -4, -2, -1, 1, 2, 4, 8):
            q = p + k * P
            if q - 2 < 0 or q + W >= lg.shape[1]:
                continue
            c = _cos(a - a.mean(), lg[:, q - 2:q + W] - lg[:, q - 2:q + W].mean())
            if c > rip:
                rip, lag = c, q
        if rip >= ripetizione:
            continue
        prima = db[max(0, p - int(0.15 * FPS)):p].mean() if p > 2 else db[p]
        dopo = db[p:p + int(0.1 * FPS)].max()
        out.append({"t": round(p / FPS, 3), "rapporto": round(float(rapp[p]), 2), "salitaDb": round(float(dopo - prima), 1),
                    "ripetizione": round(rip, 3), "_fondo": lag})
    return out, mel, P


def residuo(mel: np.ndarray, p: int, fondo: int | None, n: int) -> np.ndarray:
    """Il tratto meno il fondo musicale della battuta più somigliante (sottrazione in potenza)."""
    n = min(n, mel.shape[1] - p, mel.shape[1] - fondo if fondo is not None else n)
    seg = mel[:, p:p + n]
    if fondo is not None and n > 0:
        seg = np.maximum(seg - mel[:, fondo:fondo + n], 1e-10)
    return seg


def confronta(resto: np.ndarray, ev: list[dict], pac: dict, mel: np.ndarray, k: int = 8) -> None:
    if not ev:
        return
    segs = [_tratto(resto, e["t"]) for e in ev]
    v = _emb(segs)
    sim = v @ pac["vett"].T
    n = pac["mels"].shape[2]
    for e, row in zip(ev, sim):
        p = max(int((e["t"] - PRE) * FPS), 0)
        r = _impronta_db(residuo(mel, p, None if e["_fondo"] is None else max(e["_fondo"] - int(PRE * FPS), 0), n))
        top = np.argsort(-row)[:k]
        punti = []
        for i in top:
            ref = pac["mels"][i]
            m = min(r.shape[1], ref.shape[1])
            punti.append(max(_cos(r[:, s:m], ref[:, :m - s]) for s in range(0, 4)))
        o = np.argsort(punti)[::-1]
        best, secondo = punti[o[0]], (punti[o[1]] if len(o) > 1 else 0)
        j = int(top[0])
        e.update({"simile": str(pac["nomi"][j]), "cartella": "/".join(str(pac["nomi"][j]).split("/")[:-1]), "clap": round(float(row[j]), 3),
                  "identico": str(pac["nomi"][top[o[0]]]) if best >= 0.9 and best - secondo >= 0.03 else None,
                  "corr": round(best, 3), "margine": round(best - secondo, 3)})
        e.pop("_fondo", None)


def frasi_di(src: Path) -> list[dict]:
    f = ACQ / "trascrizioni-auto" / f"{src.stem}.json"
    if not f.exists():
        return []
    d = json.loads(f.read_text(encoding="utf-8"))
    return [{"a": s["offsets"]["from"] / 1000, "b": s["offsets"]["to"] / 1000, "testo": s["text"].strip()}
            for s in d.get("transcription", [])]


def cmd_analizza(a):
    z = np.load(OUT / "pacchetto.npz")
    pac = {k: z[k] for k in z.files}
    files = sorted(ACQ.glob("instagram-*.m4a"))
    files = [f for f in files if (ACQ / "trascrizioni-auto" / f"{f.stem}.json").exists()] + \
            [f for f in files if not (ACQ / "trascrizioni-auto" / f"{f.stem}.json").exists()]
    if a.solo:
        files = [f for f in files if any(s in f.stem for s in a.solo)]
    files = files[:a.max] if a.max else files
    for n, f in enumerate(files, 1):
        dest = OUT / f"{f.stem}.json"
        if dest.exists() and not a.forza:
            continue
        t0 = time.time()
        voce, resto = separa(f)
        ev, mel, _ = eventi(resto)
        confronta(resto, ev, pac, mel)
        fr = frasi_di(f)
        vdb = 20 * np.log10(np.sqrt(np.mean(voce ** 2)) + 1e-9)
        for e in ev:
            fra = next((x for x in fr if x["a"] - 0.3 <= e["t"] <= x["b"] + 0.3), None)
            e["frase"] = fra["testo"] if fra else None
            seg = resto[int(e["t"] * SR): int((e["t"] + 0.5) * SR)]
            e["sottoVoceDb"] = round(float(20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-9) - vdb), 1) if seg.size else None
        core.write_json(dest, {"reel": f.stem, "durata": round(len(resto) / SR, 2), "frasi": len(fr), "eventi": ev})
        print(f"[{n}/{len(files)}] {f.stem}: {len(ev)} eventi, {sum(1 for e in ev if e['identico'])} identici a un suono del pacchetto, "
              f"{time.time() - t0:.0f} s", flush=True)


def cmd_riepilogo(a):
    from collections import Counter
    tutti = [json.loads(p.read_text(encoding="utf-8")) for p in OUT.glob("instagram-*.json")]
    ev = [dict(e, reel=r["reel"]) for r in tutti for e in r["eventi"]]
    dur = sum(r["durata"] for r in tutti)
    rip = {"reel": len(tutti), "minuti": round(dur / 60, 1), "eventi": len(ev),
           "eventiPer10s": round(10 * len(ev) / max(dur, 1), 2),
           "cartelle": Counter(e["cartella"] for e in ev).most_common(),
           "dalPacchetto": Counter(e["identico"] for e in ev if e["identico"]).most_common(40)}
    core.write_json(OUT / "riepilogo.json", rip)
    print(json.dumps({k: v for k, v in rip.items() if k != "dalPacchetto"}, ensure_ascii=False, indent=1))
    print("dal pacchetto:", rip["dalPacchetto"][:20])


def main():
    ap = argparse.ArgumentParser()
    sp = ap.add_subparsers(dest="cmd", required=True)
    sp.add_parser("pacchetto").set_defaults(f=cmd_pacchetto)
    s = sp.add_parser("analizza"); s.add_argument("--solo", nargs="*"); s.add_argument("--max", type=int)
    s.add_argument("--forza", action="store_true"); s.set_defaults(f=cmd_analizza)
    sp.add_parser("riepilogo").set_defaults(f=cmd_riepilogo)
    a = ap.parse_args()
    a.f(a)


if __name__ == "__main__":
    main()
