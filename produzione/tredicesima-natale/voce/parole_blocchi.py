"""Tempi parola per parola della voce montata, trascritta a blocchi di circa 10 s tagliati nei silenzi.

Su un file lungo whisper.cpp -sow slitta anche di 1 s; su blocchi brevi è preciso. faster-whisper (strumenti/allineamento)
su questa macchina è bloccato da Smart App Control (ctranslate2). Uscita nel formato -ojf (transcription[].text/offsets ms).
Uso: python parole_blocchi.py voce-montata.wav parole-voce.json
"""
import sys, json, subprocess, tempfile, os
sys.path.append(r'C:\Users\William Casotto\AI Video Editor\produzione\audio-pipeline\.deps')
import numpy as np, soundfile as sf
from pathlib import Path

src, dst = sys.argv[1:3]
x, sr = sf.read(src); x = x.mean(1) if x.ndim > 1 else x
F = int(0.01 * sr)
e = np.array([20 * np.log10(np.sqrt((x[i:i + F] ** 2).mean()) + 1e-12) for i in range(0, len(x) - F, F)])
sil = e < np.percentile(e, 90) - 30
cuts, run = [0.0], 0
for i, s in enumerate(sil):
    run = run + 1 if s else 0
    if run == 6 and (i * F / sr - cuts[-1]) > 9:
        cuts.append((i - 3) * F / sr)
cuts.append(len(x) / sr)
W = Path.home() / '.local/whisper/cuda/Release/whisper-cli.exe'
M = Path.home() / '.cache/eyes/models/ggml-large-v3-turbo-q5_0.bin'
d = tempfile.mkdtemp(); out = []
for a, b in zip(cuts, cuts[1:]):
    w = os.path.join(d, 'b.wav')
    sf.write(w, x[int(a * sr):int(b * sr)], sr)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-ar', '16000', '-ac', '1', w + '16.wav'], check=True)
    subprocess.run([str(W), '-m', str(M), '-l', 'it', '-np', '-mc', '0', '-ojf', '-ml', '1', '-sow', '-of', w, '-f', w + '16.wav'],
                   check=True, capture_output=True)
    for s in json.load(open(w + '.json', encoding='utf-8'))['transcription']:
        if s['text'].strip():
            out.append({'text': s['text'], 'offsets': {'from': round(a * 1000 + s['offsets']['from']),
                                                       'to': round(a * 1000 + s['offsets']['to'])}})
json.dump({'transcription': out, 'motore': 'whisper.cpp a blocchi', 'blocchi': [round(c, 3) for c in cuts]},
          open(dst, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(cuts) - 1, 'blocchi', len(out), 'parole')
