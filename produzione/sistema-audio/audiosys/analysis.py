"""Motore di analisi (modulo 4): misure tecniche e musicali. I valori musicali sono stime."""
from __future__ import annotations

import math
from pathlib import Path

import numpy as np

from .core import SR, decode


def db(x: float) -> float:
    return 20 * math.log10(x) if x > 0 else float("-inf")


def true_peak(x: np.ndarray, sr: int = SR) -> float:
    """True peak stimato con sovracampionamento 4x (BS.1770)."""
    from scipy.signal import resample_poly
    if x.size == 0:
        return float("-inf")
    up = resample_poly(x.astype(np.float64), 4, 1)
    return db(float(np.max(np.abs(up))))


def transient_offset(x: np.ndarray, sr: int = SR, rel_threshold: float = 0.25) -> dict:
    """Inizio percepibile e transiente principale (secondi dall'inizio del file).

    - perceptibleStart: primo campione sopra -40 dB dal picco.
    - transient: primo campione la cui ampiezza supera rel_threshold del picco
      (il fronte d'attacco), più robusto del picco assoluto per i suoni con coda.
    - peak: posizione del picco assoluto.
    """
    a = np.abs(x)
    if a.size == 0 or a.max() == 0:
        return {"perceptibleStart": None, "transient": None, "peak": None}
    pk = float(a.max())
    above = np.flatnonzero(a >= pk * 10 ** (-40 / 20))
    tr = np.flatnonzero(a >= pk * rel_threshold)
    return {"perceptibleStart": round(above[0] / sr, 6), "transient": round(tr[0] / sr, 6),
            "peak": round(int(np.argmax(a)) / sr, 6)}


def silences(x: np.ndarray, sr: int = SR, thresh_db: float = -45.0, min_dur: float = 0.25) -> list[list[float]]:
    """Intervalli di silenzio (RMS a finestre di 10 ms sotto soglia)."""
    hop = sr // 100
    n = x.size // hop
    if n == 0:
        return []
    frames = x[: n * hop].reshape(n, hop)
    rms = np.sqrt(np.mean(frames.astype(np.float64) ** 2, axis=1) + 1e-20)
    quiet = 20 * np.log10(rms) < thresh_db
    out, start = [], None
    for i, q in enumerate(np.append(quiet, False)):
        if q and start is None:
            start = i
        elif not q and start is not None:
            if (i - start) * hop / sr >= min_dur:
                out.append([round(start * hop / sr, 3), round(i * hop / sr, 3)])
            start = None
    return out


def speech_windows(x: np.ndarray, sr: int = SR, thresh_db: float = -40.0, min_gap: float = 0.35,
                   min_dur: float = 0.12) -> list[list[float]]:
    """VAD energetico semplice: finestre in cui la voce è attiva (complemento dei silenzi)."""
    dur = x.size / sr
    gaps = silences(x, sr, thresh_db, min_gap)
    wins, cur = [], 0.0
    for s, e in gaps:
        if s - cur >= min_dur:
            wins.append([round(cur, 3), round(s, 3)])
        cur = e
    if dur - cur >= min_dur:
        wins.append([round(cur, 3), round(dur, 3)])
    return wins


def technical(path: Path) -> dict:
    """Analisi tecnica: picchi, RMS, loudness, LRA approssimata, silenzi, clipping, rumore stimato."""
    import pyloudnorm as pyln
    x = decode(path, SR, mono=False)
    if x.ndim == 1:
        x = x[:, None]
    mono = x.mean(axis=1)
    peak = float(np.max(np.abs(x))) if x.size else 0.0
    rms = float(np.sqrt(np.mean(mono.astype(np.float64) ** 2))) if mono.size else 0.0
    meter = pyln.Meter(SR)
    try:
        lufs = float(meter.integrated_loudness(x.astype(np.float64))) if x.shape[0] > SR * 0.4 else None
    except Exception:
        lufs = None
    clipped = int(np.sum(np.abs(x) >= 0.9999))
    # rumore di fondo: 10° percentile dell'RMS a finestre da 50 ms; SNR = differenza col 90°
    hop = SR // 20
    n = mono.size // hop
    snr = noise = None
    if n >= 4:
        fr = np.sqrt(np.mean(mono[: n * hop].reshape(n, hop).astype(np.float64) ** 2, axis=1) + 1e-20)
        noise = 20 * math.log10(np.percentile(fr, 10))
        snr = 20 * math.log10(np.percentile(fr, 90)) - noise
    return {
        "peakDbfs": round(db(peak), 2),
        "truePeakDbtp": round(true_peak(mono if x.shape[1] == 1 else x[:, int(np.argmax(np.max(np.abs(x), axis=0)))]), 2),
        "rmsDbfs": round(db(rms), 2),
        "integratedLufs": None if lufs is None or math.isinf(lufs) else round(lufs, 2),
        "clippedSamples": clipped,
        "noiseFloorDbfs": None if noise is None else round(noise, 1),
        "snrEstimateDb": None if snr is None else round(snr, 1),
        "silences": silences(mono),
        "onset": transient_offset(mono),
    }


def musical(path: Path) -> dict:
    """BPM, beat, onset, centroide, inviluppo energetico, tonalità stimata (librosa). Valori probabilistici."""
    import librosa
    y = decode(path, 22050, mono=True).astype(np.float32)
    sr = 22050
    if y.size < sr:
        return {"note": "troppo breve per l'analisi musicale"}
    tempo, beats = librosa.beat.beat_track(y=y, sr=sr, units="time")
    onsets = librosa.onset.onset_detect(y=y, sr=sr, units="time")
    centroid = float(np.mean(librosa.feature.spectral_centroid(y=y, sr=sr)))
    rms = librosa.feature.rms(y=y)[0]
    # inviluppo in 8 segmenti: profilo dinamico
    seg = np.array_split(rms, 8)
    env = [round(float(20 * np.log10(np.mean(s) + 1e-9)), 1) for s in seg]
    chroma = librosa.feature.chroma_cqt(y=y, sr=sr).mean(axis=1)
    names = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
    major = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
    minor = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])
    best = max(((float(np.corrcoef(np.roll(prof, k), chroma)[0, 1]), names[k] + suf)
                for prof, suf in ((major, " maj"), (minor, " min")) for k in range(12)))
    t = float(np.atleast_1d(tempo)[0])
    # il tempo di beat_track è quantizzato dal tempogramma (es. 117,45 per 120): si raffina con
    # l'intervallo medio fra primo e ultimo beat, che non accumula la quantizzazione dei frame.
    refined = t
    if len(beats) >= 8:
        span = float(beats[-1] - beats[0]) / (len(beats) - 1)
        if span > 0 and abs(60 / span - t) / t < 0.08:
            refined = 60 / span
    return {
        "bpm": round(refined, 2),
        "tempogramBpm": round(t, 2),
        "beatTimes": [round(float(b), 3) for b in beats],
        "onsetCount": int(len(onsets)),
        "spectralCentroidHz": round(centroid, 1),
        "energyEnvelopeDb": env,
        "keyEstimate": best[1], "keyConfidence": round(best[0], 2),
        "estimated": True,
    }
