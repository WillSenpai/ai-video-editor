"""Tavole del libro per la bozza: ingrandimento 2,5x (Lanczos + leggera maschera di contrasto), doppie pagine unite,
Elmer scontornato dal fondo bianco (pagine 1 e 3). Uso: PYTHONPATH=.pylib python strumenti/prepara_tavole.py"""
import os, cv2, numpy as np
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(R, 'sorgenti', 'immagini'); OUT = os.path.join(R, 'bozza-16x9', 'assets', 'tavole'); os.makedirs(OUT, exist_ok=True)
TAV = {1: [1], 2: [3], 3: [8], 4: [13], 5: [16], 6: [20], 7: [22], 8: [24, 25], 9: [28], 10: [31], 11: [33], 12: [36], 13: [37],
       14: [40, 41], 15: [42, 43], 16: [45], 17: [48], 18: [50], 19: [52], 20: [56], 21: [57], 22: [59]}
def ingrandisci(im, f=2.5):
    g = cv2.resize(im, None, fx=f, fy=f, interpolation=cv2.INTER_LANCZOS4)
    sf = cv2.GaussianBlur(g, (0, 0), 2.2)
    return cv2.addWeighted(g, 1.35, sf, -0.35, 0)
for p, nn in TAV.items():
    ims = [cv2.imread(os.path.join(SRC, f'img-{p:03d}-{n:03d}.jpg')) for n in nn]
    if len(ims) > 1:
        h = min(i.shape[0] for i in ims); ims = [cv2.resize(i, (round(i.shape[1] * h / i.shape[0]), h), interpolation=cv2.INTER_AREA) if i.shape[0] != h else i for i in ims]
    im = ingrandisci(np.hstack(ims) if len(ims) > 1 else ims[0])
    cv2.imwrite(os.path.join(OUT, f't{p:02d}.jpg'), im, [cv2.IMWRITE_JPEG_QUALITY, 92])
    print(f't{p:02d}', im.shape[1], 'x', im.shape[0])
# Elmer scontornato: il fondo bianco diventa trasparente (soglia morbida sulla distanza dal bianco)
for p in (1, 3):
    im = cv2.imread(os.path.join(OUT, f't{p:02d}.jpg')).astype(np.float32)
    d = np.max(255 - im, axis=2)                       # quanto il pixel si allontana dal bianco
    a = np.clip((d - 18) / 30, 0, 1)
    a = cv2.morphologyEx((a * 255).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    a = cv2.GaussianBlur(a, (0, 0), 1.0)
    cv2.imwrite(os.path.join(OUT, f't{p:02d}-scontornato.png'), np.dstack([im.astype(np.uint8), a]))
    print(f't{p:02d}-scontornato.png')
