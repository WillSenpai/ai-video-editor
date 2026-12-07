"""Tagli a mano sulla registrazione della voce, prima di voce_montaggio.py (che toglie pause e ripetizioni immediate).
Ogni taglio si sposta sul punto di minima energia vicino ai confini stimati, con dissolvenze di 8 ms.
Uso (Python 3.11 di uv): python tagli_manuali.py registrazione.wav pre-montaggio.wav
"""
import sys, json
sys.path.append(r'C:\Users\William Casotto\AI Video Editor\produzione\audio-pipeline\.deps')
import numpy as np, soundfile as sf

# [inizio, fine, motivo] in secondi della registrazione originale (trascrizione whisper + misure di energia)
TAGLI = [   # confini dal profilo di energia e dalla ritrascrizione dei pezzi (02/12/2026)
    (87.62, 96.42, 'prima versione di «Ogni rata che paghi…»: resta la seconda, ripetuta da William'),
    (115.56, 116.36, 'intercalare «ovviamente» (la linea di credito no, ovviamente)'),
]
src, dst = sys.argv[1], sys.argv[2]
x, sr = sf.read(src)
F = int(0.01 * sr)

def energia(t):
    i = int(t * sr); s = x[max(0, i - F):i + F]
    return float(np.sqrt((s ** 2).mean()) + 1e-12)

def minimo(a, b):
    ts = np.arange(a, b, 0.005)
    return float(ts[int(np.argmin([energia(t) for t in ts]))])

tenuti, t0, log = [], 0.0, []
for a, b, motivo in TAGLI:
    a2, b2 = max(0.0, minimo(a - 0.04, a + 0.03)) if a > 0 else 0.0, minimo(b - 0.005, b + 0.03)
    tenuti.append((t0, a2)); t0 = b2
    log.append({'taglio': [round(a2, 3), round(b2, 3)], 'stima': [a, b], 'motivo': motivo})
tenuti.append((t0, len(x) / sr))
tenuti = [(a, b) for a, b in tenuti if b - a > 0.05]
D = int(0.008 * sr)
pezzi = []
for k, (a, b) in enumerate(tenuti):
    p = x[int(a * sr):int(b * sr)].copy()
    if k > 0: p[:D] *= np.linspace(0, 1, D)
    if k + 1 < len(tenuti): p[-D:] *= np.linspace(1, 0, D)
    pezzi.append(p)
sf.write(dst, np.concatenate(pezzi), sr, subtype='PCM_24')
json.dump(log, open(dst.rsplit('.', 1)[0] + '-tagli.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('\n'.join(f"{l['taglio']} {l['motivo']}" for l in log))
print('durata', round(sum(len(p) for p in pezzi) / sr, 2), 's')
