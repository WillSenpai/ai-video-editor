"""Valzer da circo inquietante per «Ore libere»: composizione originale, sintesi numpy.
La durata si adatta alla voce (argomento: secondi di voce). Uso: python musica_circo.py 64.1
Uscita: musica_circo_creepy.wav (48 kHz stereo, 24 bit)."""
import sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2] / "sistema-audio"
sys.path.append(str(ROOT.parent / "audio-pipeline" / ".deps"))
import numpy as np
import soundfile as sf
from scipy.signal import fftconvolve, butter, sosfilt

SR = 48000
rng = np.random.default_rng(7)
voce_s = float(sys.argv[1]) if len(sys.argv) > 1 else 64.0
BPM = 96.0
beat = 60.0 / BPM
bars = int(np.ceil((voce_s + 3.0) / (3 * beat)))   # coda dopo la voce
bars = max(bars, 36)
TAIL = 4                                           # battute finali di rallentamento

# progressione di 8 battute in la minore armonica, ripetuta
CH = {"Am": (57, [57, 60, 64]), "Dm": (50, [53, 57, 62]), "E7": (52, [56, 59, 62])}
PROG = ["Am", "Am", "E7", "E7", "Am", "Dm", "E7", "Am"]
MEL = [[76, 81, 76], [72, 76, 72], [68, 71, 74], [71, 68, 71],
       [69, 72, 76], [77, 74, 77], [76, 71, 68], [69, None, None]]


def mtof(m, cents=0.0):
    return 440.0 * 2 ** ((m - 69 + cents / 100.0) / 12)


# mappa dei tempi: rallentamento progressivo nelle ultime battute
times = []
t = 0.0
for b in range(bars * 3):
    bar = b // 3
    k = 1.0 + (0.9 * (bar - (bars - TAIL)) / TAIL if bar >= bars - TAIL else 0.0)
    times.append((t, k))
    t += beat * k
total = t + 3.5
out = np.zeros((int(total * SR), 2))


def add(sig, start, pan=0.0, gain=1.0):
    i = int(start * SR)
    n = min(len(sig), len(out) - i)
    if n <= 0:
        return
    out[i:i + n, 0] += sig[:n] * gain * (1 - max(pan, 0))
    out[i:i + n, 1] += sig[:n] * gain * (1 + min(pan, 0))


def calliope(f, dur, vib=5.0, depth=0.004):
    n = int(dur * SR); x = np.arange(n) / SR
    ph = 2 * np.pi * f * x + depth * f / vib * np.sin(2 * np.pi * vib * x) * 2 * np.pi / (2 * np.pi)
    s = sum(np.sin(h * ph) / h for h in (1, 3, 5, 7, 9))
    s += 0.02 * rng.standard_normal(n)                       # soffio
    env = np.minimum(x / 0.012, 1) * np.exp(-x / (dur * 0.9)) * np.minimum((dur - x) / 0.03, 1).clip(0)
    return s * env


def musicbox(f, dur=1.6):
    n = int(dur * SR); x = np.arange(n) / SR
    s = sum(a * np.sin(2 * np.pi * f * r * x) * np.exp(-x * d)
            for r, a, d in ((1, 1.0, 2.2), (2.76, 0.45, 4.5), (5.4, 0.25, 7.0), (8.9, 0.1, 10.0)))
    return s * np.minimum(x / 0.002, 1)


def bass(f, dur):
    n = int(dur * SR); x = np.arange(n) / SR
    s = np.sin(2 * np.pi * f * x) + 0.5 * np.sin(4 * np.pi * f * x) + 0.2 * np.sin(6 * np.pi * f * x)
    return s * np.minimum(x / 0.005, 1) * np.exp(-x / (dur * 0.7))


def stab(fs, dur):
    n = int(dur * SR); x = np.arange(n) / SR
    s = sum(np.sign(np.sin(2 * np.pi * f * x)) * 0.25 + np.sin(2 * np.pi * f * x) for f in fs)
    return s * np.minimum(x / 0.004, 1) * np.exp(-x / (dur * 0.5))


for b, (t0, k) in enumerate(times):
    bar, pos = divmod(b, 3)
    last = bar >= bars - TAIL
    prog = PROG[bar % 8]
    root, notes = CH[prog]
    prog_pos = bar / max(bars - 1, 1)
    # scordatura crescente (centesimi), il finale cala di tono
    cents = rng.normal(0, 4 + 22 * prog_pos) - (40 * (bar - (bars - TAIL)) / TAIL if last else 0)
    dur = beat * k
    intro = bar < 4
    if pos == 0 and not intro:
        add(bass(mtof(root - 12, cents), dur * 0.9), t0, 0, 0.30)
    if pos > 0 and not intro:
        add(stab([mtof(n - 12, cents) for n in notes], dur * 0.55), t0, 0.1 * (-1) ** pos, 0.07)
    m = MEL[bar % 8][pos]
    if m is not None:
        if intro or last or bar % 8 >= 6 and bar % 16 >= 8 and prog_pos > 0.6:
            add(musicbox(mtof(m + 12, cents * 0.6)), t0, 0.3 * (-1) ** pos, 0.35)
        if not intro and not last:
            add(calliope(mtof(m, cents), dur * 0.92), t0, -0.25 * (-1) ** pos, 0.16)
    if bar >= 16 and not last and pos == 1 and bar % 4 == 3:  # controcanto che si stona
        add(calliope(mtof(m + 7 if m else 74, cents + 30), dur * 1.8, vib=6.5, depth=0.009), t0, 0.4, 0.07)

# riverbero sintetico (coda 1,8 s) e leggero scurimento
ir = rng.standard_normal((int(1.8 * SR), 2)) * np.exp(-np.arange(int(1.8 * SR))[:, None] / (0.5 * SR))
wet = np.stack([fftconvolve(out[:, c], ir[:, c])[:len(out)] for c in range(2)], axis=1)
wet *= 0.12 * np.max(np.abs(out)) / max(np.max(np.abs(wet)), 1e-9)
mix = out * 0.8 + wet
mix = sosfilt(butter(2, 9000, "low", fs=SR, output="sos"), mix, axis=0)
fade = np.ones(len(mix)); n_out = int(2.5 * SR)
fade[-n_out:] = np.linspace(1, 0, n_out) ** 2
fade[:int(0.05 * SR)] = np.linspace(0, 1, int(0.05 * SR))
mix *= fade[:, None]
mix *= 10 ** (-3 / 20) / np.max(np.abs(mix))
dest = Path(__file__).parent / "musica_circo_creepy.wav"
sf.write(dest, mix, SR, subtype="PCM_24")
print(dest, round(len(mix) / SR, 1), "s", bars, "battute", BPM, "BPM")
