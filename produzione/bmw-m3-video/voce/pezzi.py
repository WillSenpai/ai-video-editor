"""Divide una zona della registrazione nei punti di silenzio e trascrive ogni pezzo da solo (whisper), per trovare i
confini esatti delle parole da tagliare. Uso: python pezzi.py registrazione.wav inizio fine [soglia_db]"""
import sys, subprocess, os, tempfile
sys.path.append(r'C:\Users\William Casotto\AI Video Editor\produzione\audio-pipeline\.deps')
import numpy as np, soundfile as sf
WH = os.path.expanduser(r'~\.local\whisper\cuda\Release\whisper-cli.exe')
MO = os.path.expanduser(r'~\.cache\eyes\models\ggml-large-v3-turbo-q5_0.bin')
f, a, b = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]); soglia = float(sys.argv[4]) if len(sys.argv) > 4 else -34
x, sr = sf.read(f)
st = 0.01
db = [20 * np.log10(np.sqrt((x[int(t * sr):int((t + st) * sr)] ** 2).mean()) + 1e-9) for t in np.arange(a, b, st)]
voce = [d > soglia for d in db]
pezzi, inizio = [], None
for i, v in enumerate(voce + [False]):
    t = a + i * st
    if v and inizio is None: inizio = t
    if not v and inizio is not None:
        # il pezzo finisce solo dopo almeno 40 ms di silenzio
        if all(not w for w in voce[i:i + 4]): pezzi.append((inizio, t)); inizio = None
for p0, p1 in pezzi:
    tmp = os.path.join(tempfile.gettempdir(), 'pz.wav')
    s = x[int(max(0, p0 - 0.03) * sr):int((p1 + 0.03) * sr)]
    pad = np.zeros(int(0.4 * sr))
    sf.write(tmp, np.concatenate([pad, s, pad]), sr)
    out = subprocess.run([WH, '-m', MO, '-l', 'it', '-nt', '-f', tmp], capture_output=True, text=True, encoding='utf-8', errors='replace').stdout
    print(f'{p0:7.2f}-{p1:7.2f}  {" ".join(out.split())}')
