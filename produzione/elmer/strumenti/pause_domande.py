"""Allunga il silenzio dopo le domande ai bambini (scena 16) e salva la voce finale con la sua mappa delle parole.
Uso (Python 3.11 del sistema audio): python strumenti/pause_domande.py audio/lavoro/r2-montata.wav audio/lavoro/r2-montata.json audio/voce-elmer.wav audio/voce-elmer-parole.json"""
import json, re, sys, unicodedata
from pathlib import Path
sys.path.append(str(Path(__file__).resolve().parents[2] / 'audio-pipeline' / '.deps'))
import numpy as np, soundfile as sf
PAUSA = 2.0
norm = lambda w: re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', w.lower()).encode('ascii', 'ignore').decode())
wav, js, out_wav, out_js = map(Path, sys.argv[1:5])
x, sr = sf.read(wav, dtype='float32')
d = json.load(open(js, encoding='utf-8'))
parole = [{'t': s['text'].strip(), 's': s['offsets']['from'] / 1000, 'e': s['offsets']['to'] / 1000} for s in d['transcription'] if s['text'].strip() and not s['text'].strip().startswith('[_')]
punti = []
for i, w in enumerate(parole[:-1]):
    if norm(w['t']) in ('sei', 'patto') and w['t'].endswith('?'):
        gap = parole[i + 1]['s'] - w['e']
        # punto più silenzioso (finestre di 10 ms) tra la fine della domanda e l'inizio della parola dopo, con un po' di margine
        a0, a1 = int((w['e'] - 0.05) * sr), int((max(parole[i + 1]['s'], w['e']) + 0.25) * sr); h = int(0.01 * sr)
        rms = [float(np.sqrt((x[j:j + h] ** 2).mean())) for j in range(a0, a1 - h, h)]
        t = (a0 + h * int(np.argmin(rms)) + h // 2) / sr
        punti.append((t, max(0.0, PAUSA - gap), w['t']))
        print(f'   silenzio scelto a {t:.2f} s (livello {20 * np.log10(min(rms) + 1e-9):.1f} dBFS)')
pezzi, cur, spost = [], 0, []
for t, agg, parola in punti:
    k = int(t * sr); pezzi += [x[cur:k], np.zeros(int(agg * sr), dtype=np.float32)]; cur = k; spost.append((t, agg)); print(f'+{agg:.2f} s dopo «{parola}» a {t:.2f} s')
pezzi.append(x[cur:]); y = np.concatenate(pezzi)
sf.write(out_wav, y, sr, subtype='PCM_24')
sposta = lambda tt: tt + sum(a for t0, a in spost if tt >= t0)
json.dump([{'parola': w['t'], 'inizio': round(sposta(w['s']), 3), 'fine': round(sposta(w['e']), 3)} for w in parole], open(out_js, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('durata', round(len(y) / sr, 3))
