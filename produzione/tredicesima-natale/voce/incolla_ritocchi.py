"""Incolla i ritocchi di William (ritocco1-4.wav, 08/12/2026) al posto delle frasi corrispondenti nella ripresa intera.

Ogni ritocco è una frase registrata di nuovo. Il programma:
- trova la stessa frase nella ripresa intera, abbinando le prime e le ultime 3 parole sui tempi whisper (-ojf -ml 1 -sow);
- taglia nel punto più silenzioso tra la parola prima e quella dopo;
- pareggia il livello del ritocco sul parlato attorno, con lo stesso metodo di iphone-rate-video/voce/sostituisci_frase.py;
- incolla con dissolvenze di 8 ms e 0,10 s di silenzio per lato. voce_montaggio poi accorcia le pause oltre 0,18 s.

Uso (Python 3.11 di uv, PYTHONPATH=../../audio-pipeline/.deps):
  python incolla_ritocchi.py voce-originale-integra.wav pre-montaggio.wav ritocco1 ritocco2 ritocco3 ritocco4
I tempi delle parole sono letti da parole-<nome>.json.
"""
import sys, json, re, unicodedata
sys.path.append(r'C:\Users\William Casotto\AI Video Editor\produzione\audio-pipeline\.deps')
import numpy as np, soundfile as sf


def norma(t):
    t = unicodedata.normalize('NFD', t.lower())
    t = ''.join(c for c in t if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]', '', t)


def parole(nome):
    d = json.load(open(f'parole-{nome}.json', encoding='utf-8'))
    out = []
    for s in d['transcription']:
        n = norma(s['text'])
        if n:
            out.append((n, s['offsets']['from'] / 1000, s['offsets']['to'] / 1000, s['text'].strip()))
    return out


def trova(seq, sub, da=0):
    """Indice del primo punto di seq (da 'da' in poi) dove compare la sequenza sub."""
    for i in range(da, len(seq) - len(sub) + 1):
        if [w[0] for w in seq[i:i + len(sub)]] == sub:
            return i
    raise SystemExit(f'non trovato: {sub}')


src, dst, *nomi = sys.argv[1:]
x, sr = sf.read(src)
if x.ndim > 1:
    x = x.mean(axis=1)
F = int(0.01 * sr)
db = lambda s: 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-12)
profilo = lambda s: np.array([db(s[i:i + F]) for i in range(0, len(s) - F, F)])


def minimo(s, a, b):
    """Istante più silenzioso fra a e b (finestre da 10 ms, passo 5 ms)."""
    i0, i1 = int(a * sr), max(int(b * sr), int(a * sr) + F + 1)
    p = [db(s[i:i + F]) for i in range(i0, i1 - F, int(0.005 * sr))] or [0]
    return (i0 + int(np.argmin(p)) * int(0.005 * sr)) / sr


def parlato(s):
    q = profilo(s); t = np.percentile(q, 90) - 20
    return 10 * np.log10(np.mean(10 ** (q[q > t] / 10)))


import subprocess, tempfile, os
from pathlib import Path
WHISPER = Path.home() / '.local/whisper/cuda/Release/whisper-cli.exe'
MODEL = Path.home() / '.cache/eyes/models/ggml-large-v3-turbo-q5_0.bin'


def locale(t0, t1):
    """Ritrascrive solo [t0, t1]: su un file lungo -sow slitta (fino a 1 s), su 16 s è preciso."""
    d = tempfile.mkdtemp()
    w = os.path.join(d, 'f.wav')
    sf.write(w, x[int(t0 * sr):int(t1 * sr)], sr)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-ar', '16000', '-ac', '1', w + '16.wav'], check=True)
    subprocess.run([str(WHISPER), '-m', str(MODEL), '-l', 'it', '-np', '-ojf', '-ml', '1', '-sow', '-of', w, '-f', w + '16.wav'],
                   check=True, capture_output=True)
    js = json.load(open(w + '.json', encoding='utf-8'))
    return [(norma(s['text']), t0 + s['offsets']['from'] / 1000, t0 + s['offsets']['to'] / 1000, s['text'].strip())
            for s in js['transcription'] if norma(s['text'])]


def confine(chiave, stima, inizio):
    """Tempo preciso dell'inizio (inizio=True) o della fine di una sequenza di 3 parole, e la parola vicina."""
    L = locale(max(0, stima - 8), min(len(x) / sr, stima + 8))
    k = trova(L, chiave)
    if inizio:
        return L[k][1], (L[k - 1][2] if k > 0 else L[k][1] - 0.3)
    k += len(chiave) - 1
    return L[k][2], (L[k + 1][1] if k + 1 < len(L) else L[k][2] + 0.3)


W = parole(src.rsplit('.', 1)[0])
sostituzioni = []
for nome in nomi:
    R = parole(nome)
    i = trova(W, [w[0] for w in R[:3]])
    j = trova(W, [w[0] for w in R[-3:]], i) + 2
    s0, prima_fine = confine([w[0] for w in R[:3]], W[i][1], True)
    e0, dopo_inizio = confine([w[0] for w in R[-3:]], W[j][2], False)
    dopo_inizio = min(dopo_inizio, len(x) / sr - 0.02)
    a = minimo(x, min(prima_fine, s0 - 0.02), s0)
    b = minimo(x, e0, max(dopo_inizio, e0 + 0.03))
    y, sr2 = sf.read(f'{nome}.wav')
    if y.ndim > 1:
        y = y.mean(axis=1)
    assert sr2 == sr, (nome, sr2, sr)
    p = profilo(y)[:-3]; thr = np.percentile(p, 90) - 28; v = np.where(p > thr)[0]
    y0 = max(0, v[0] * F - int(0.04 * sr)); y1 = min(len(y), (v[-1] + 1) * F + int(0.04 * sr))
    y = y[y0:y1].copy()
    g = parlato(np.concatenate([x[max(0, int((a - 6) * sr)):int(a * sr)], x[int(b * sr):int((b + 6) * sr)]])) - parlato(y)
    y *= 10 ** (g / 20)
    T = 10 ** (-1.5 / 20); m = np.abs(y) > T
    y[m] = np.sign(y[m]) * (T + (1 - T) * np.tanh((np.abs(y[m]) - T) / (1 - T)))
    sostituzioni.append(dict(nome=nome, a=a, b=b, y=y, g=round(float(g), 2),
                             tolto=' '.join(w[3] for w in W[i:j + 1]), nuovo=' '.join(w[3] for w in R)))

sostituzioni.sort(key=lambda s: s['a'])
D = int(0.008 * sr); gap = np.zeros(int(0.10 * sr)); pezzi = []; cur = 0.0
for s in sostituzioni:
    l = x[int(cur * sr):int(s['a'] * sr)].copy(); l[-D:] *= np.linspace(1, 0, D)
    if pezzi:
        l[:D] *= np.linspace(0, 1, D)
    y = s['y']; y[:D] *= np.linspace(0, 1, D); y[-D:] *= np.linspace(1, 0, D)
    pezzi += [l, gap, y, gap]; cur = s['b']
r = x[int(cur * sr):].copy()
if len(r) > D:
    r[:D] *= np.linspace(0, 1, D); pezzi.append(r)
out = np.concatenate(pezzi)
sf.write(dst, out, sr, subtype='PCM_24')
info = [{k: (round(v, 3) if isinstance(v, float) else v) for k, v in s.items() if k != 'y'} for s in sostituzioni]
json.dump(info, open(dst.rsplit('.', 1)[0] + '-ritocchi.json', 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
for s in info:
    print(s['nome'], s['a'], '→', s['b'], f"{s['g']:+} dB\n  tolto: {s['tolto']}\n  nuovo: {s['nuovo']}")
print('durata', round(len(out) / sr, 2), 's')
