"""Sostituisce in pre-montaggio.wav la frase «E la rata diventa … interessi inclusi» (detta 63,50 per errore)
con la nuova registrazione di William (rata-corretta.wav, 02/12/2026). Il livello si pareggia sul parlato vicino.
Uso (Python 3.11 di uv): python sostituisci_frase.py pre-montaggio.wav rata-corretta.wav uscita.wav"""
import sys, json
sys.path.append(r'C:\Users\William Casotto\AI Video Editor\produzione\audio-pipeline\.deps')
import numpy as np, soundfile as sf
src, nuova, dst = sys.argv[1:4]
x, sr = sf.read(src); y, sr2 = sf.read(nuova); assert sr == sr2
F = int(0.01 * sr)
def db(s): return 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-12)
def profilo(s): return np.array([db(s[i:i + F]) for i in range(0, len(s) - F, F)])
def minimo(s, a, b):
    i0, i1 = int(a * sr), int(b * sr); p = [db(s[i:i + F]) for i in range(i0, i1, int(0.005 * sr))]
    return (i0 + int(np.argmin(p)) * int(0.005 * sr)) / sr
# confini nella vecchia registrazione: prima di «E» (57,90) e prima di «Il telefono» (63,34)
a = minimo(x, 57.70, 57.95); b = minimo(x, 63.22, 63.40)
# nuova frase: dal primo parlato all'ultimo, con 40 ms di margine
p = profilo(y)[:-30]; thr = np.percentile(p, 90) - 28; voce = np.where(p > thr)[0]
y0 = max(0, voce[0] * F - int(0.04 * sr)); y1 = min(len(y), (voce[-1] + 1) * F + int(0.04 * sr))
y = y[y0:y1].copy()
# livello: parlato (sopra soglia) dei 10 s attorno contro parlato della nuova frase
def parlato(s):
    q = profilo(s); t = np.percentile(q, 90) - 20; return 10 * np.log10(np.mean(10 ** (q[q > t] / 10)))
g = parlato(np.concatenate([x[int((a - 6) * sr):int(a * sr)], x[int(b * sr):int((b + 6) * sr)]])) - parlato(y)
y *= 10 ** (g / 20)
# limitatore morbido: solo i picchi sopra -1,5 dBFS vengono arrotondati (la nuova frase è già vicina a 0 dBFS)
T = 10 ** (-1.5 / 20); m = np.abs(y) > T
y[m] = np.sign(y[m]) * (T + (1 - T) * np.tanh((np.abs(y[m]) - T) / (1 - T)))
D = int(0.008 * sr)
y[:D] *= np.linspace(0, 1, D); y[-D:] *= np.linspace(1, 0, D)
l = x[:int(a * sr)].copy(); r = x[int(b * sr):].copy(); l[-D:] *= np.linspace(1, 0, D); r[:D] *= np.linspace(0, 1, D)
gap = np.zeros(int(0.10 * sr))
out = np.concatenate([l, gap, y, gap, r])
sf.write(dst, out, sr, subtype='PCM_24')
info = {'tolto': [round(a, 3), round(b, 3)], 'nuova': [round(y0 / sr, 3), round(y1 / sr, 3)], 'guadagno_db': round(g, 2),
        'picco_nuova_dbfs': round(db(y[np.argmax(np.abs(y)) - 1:np.argmax(np.abs(y)) + 1]) if len(y) else 0, 1)}
json.dump(info, open(dst.rsplit('.', 1)[0] + '-sostituzione.json', 'w'), indent=1); print(info, 'durata', round(len(out) / sr, 2))
