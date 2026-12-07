"""Tagli dopo la prova v0.1 (William, 02/12/2026: «ci sono ripetizioni che vanno eliminate»).
Lavora su pre-montaggio-v2.wav (tempi di quel file) e scrive pre-montaggio-v3.wav; poi si rifà voce_montaggio.py.
- «…con SmartLine. SmartLine è una linea…»: via il secondo «SmartLine» (e il respiro prima), resta «…con SmartLine. È una linea…»;
- giunta della frase ri-registrata: via il buco di silenzio digitale e il mezzo secondo di respiro prima di «Il telefono».
Ogni confine si cerca nel punto di energia minima della sua finestra; giunte con dissolvenza di 8 ms.
Uso (Python 3.11 di uv): python tagli_finali.py pre-montaggio-v2.wav pre-montaggio-v3.wav"""
import sys, json
sys.path.append(r'C:\Users\William Casotto\AI Video Editor\produzione\audio-pipeline\.deps')
import numpy as np, soundfile as sf
src, dst = sys.argv[1:3]
x, sr = sf.read(src)
F = int(0.01 * sr)
def db(s): return 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-12)
def minimo(a, b):
    passo = int(0.005 * sr); i0 = int(a * sr)
    p = [db(x[i:i + F]) for i in range(i0, int(b * sr), passo)]
    return (i0 + int(np.argmin(p)) * passo) / sr
# finestre (tempi di pre-montaggio-v2) ricavate da edl.json e dal profilo di energia della voce montata
TAGLI = [
    # William, 02/12 (prova v0.1, 33 s e 49 s): whisper aveva fuso le due copie in una, il controllo non le vedeva
    (minimo(33.54, 33.78), minimo(34.52, 34.60), 'partenza falsa «sono cento…» prima di «sono 150 euro in più»'),
    (minimo(50.10, 50.28), minimo(52.95, 53.24), 'prima versione di «Il sito mi propone subito una custodia… c\'è»'),
    (minimo(63.66, 63.70), minimo(64.18, 64.24), 'buco e respiro alla giunta, prima di «Il telefono»'),
    # «con SmartLine. SmartLine è…»: via la seconda copia. Il suo «Line» è legato a «è» senza pausa: chiudendo il taglio
    # a 83,17 restava un «…ne» monco (William, prova v0.2 a 1:13). Fine fissa a 83,285, l'attacco della vocale «è»
    # (provato con whisper sulla giunta: «con SmartLine. È una linea»).
    (minimo(82.22, 82.30), 83.285, 'seconda «SmartLine» ripetuta, intera'),
]
fade = int(0.008 * sr)
pezzi, prima = [], 0
for a, b, nota in TAGLI:
    pezzi.append(x[int(prima * sr):int(a * sr)].copy()); prima = b
    print(f'taglio {a:.3f}-{b:.3f} s ({b - a:.2f} s): {nota}')
pezzi.append(x[int(prima * sr):].copy())
for k in range(len(pezzi)):
    r = np.linspace(0, 1, fade)
    if x.ndim > 1: r = r[:, None]
    if k > 0: pezzi[k][:fade] *= r
    if k < len(pezzi) - 1: pezzi[k][-fade:] *= r[::-1]
sf.write(dst, np.concatenate(pezzi), sr, subtype='PCM_24')
json.dump({'tagli': [[round(a, 3), round(b, 3), n] for a, b, n in TAGLI]}, open(dst.replace('.wav', '-tagli.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
