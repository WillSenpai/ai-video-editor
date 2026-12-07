"""Estrae dal PDF di Elmer le schede CAA (simbolo + parola) in ordine di lettura, divise in frasi, e le tavole.
Uso (dalla cartella produzione/elmer, con le librerie locali):  PYTHONPATH=.pylib python strumenti/estrai_caa.py
Richiede sorgenti/pagine/p-XX.png (pdftoppm -r 200) e sorgenti/testo-bbox.html (pdftotext -bbox di poppler).
Scrive bozza-16x9/assets/schede/pXX-NN.png e bozza-16x9/dati/caa.json."""
import os, re, json, html
import numpy as np, cv2

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DPI = 200; K = DPI / 72.0
OUT = os.path.join(R, 'bozza-16x9'); os.makedirs(os.path.join(OUT, 'assets', 'schede'), exist_ok=True); os.makedirs(os.path.join(OUT, 'dati'), exist_ok=True)
PUNT = {'.', ',', ':', '!', '?', '"', ';', '!!'}

testo = open(os.path.join(R, 'sorgenti', 'testo-bbox.html'), encoding='utf-8').read()
pagine = re.split(r'<page ', testo)[1:]

def riquadri(img):
    g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    _, b = cv2.threshold(g, 140, 255, cv2.THRESH_BINARY_INV)
    cs, _ = cv2.findContours(b, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
    out = []
    for c in cs:
        x, y, w, h = cv2.boundingRect(c)
        if 150 <= h <= 215 and 150 <= w <= 560:
            a = cv2.approxPolyDP(c, 0.02 * cv2.arcLength(c, True), True)
            if len(a) == 4 and cv2.contourArea(c) > 0.85 * w * h: out.append((x, y, w, h))
    # toglie i doppioni (bordo interno/esterno)
    out.sort(key=lambda r: -r[2] * r[3]); tenuti = []
    for r in out:
        if not any(abs(r[0] - t[0]) < 15 and abs(r[1] - t[1]) < 15 for t in tenuti): tenuti.append(r)
    return tenuti

risultato = []
for i, pg in enumerate(pagine, start=1):
    img = cv2.imread(os.path.join(R, 'sorgenti', 'pagine', f'p-{i:02d}.png'))
    box = riquadri(img)
    parole = [(float(a) * K, float(b) * K, float(c) * K, float(d) * K, html.unescape(t)) for a, b, c, d, t in
              re.findall(r'xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)</word>', pg)]
    schede = [{'x': x, 'y': y, 'w': w, 'h': h, 'etichetta': [], 'tipo': 'scheda'} for x, y, w, h in box]
    sciolte = []
    for x0, y0, x1, y1, t in parole:
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        s = next((s for s in schede if s['x'] <= cx <= s['x'] + s['w'] and s['y'] <= cy <= s['y'] + s['h']), None)
        if s: s['etichetta'].append((x0, t))
        else: sciolte.append({'x': x0, 'y': y0, 'w': x1 - x0, 'h': y1 - y0, 'testo': t, 'tipo': 'punt' if t in PUNT else 'parola'})
    schede = [s for s in schede if s['etichetta']]
    for s in schede: s['etichetta'] = ' '.join(t for _, t in sorted(s['etichetta'])).replace('i l', 'il').replace('G li', 'Gli').replace('l i', 'li')
    # righe: raggruppa le schede per altezza, poi assegna punteggiatura e parole sciolte alla riga
    schede.sort(key=lambda s: s['y']); righe = []
    for s in schede:
        if righe and abs(righe[-1]['y'] - s['y']) < 60: righe[-1]['el'].append(s)
        else: righe.append({'y': s['y'], 'h': s['h'], 'el': [s]})
    for p in sciolte:
        cy = p['y'] + p['h'] / 2
        dentro = [r for r in righe if r['y'] - 30 <= cy <= r['y'] + r['h'] + 40]
        if dentro: dentro[0]['el'].append(p)
        elif p['tipo'] == 'parola':   # testo grande fuori dalle righe (BUM, OH): riga propria
            righe.append({'y': p['y'], 'h': p['h'], 'el': [p]})
    righe.sort(key=lambda r: r['y'])
    seq = [e for r in righe for e in sorted(r['el'], key=lambda e: e['x'])]
    frasi, cor = [], []
    for e in seq:
        if e['tipo'] == 'punt':
            if cor and e['testo'] in {',', ':'}: cor[-1]['dopo'] = cor[-1].get('dopo', '') + e['testo']
            if e['testo'] in {'.', '!', '?', '!!'} and cor: cor[-1]['dopo'] = cor[-1].get('dopo', '') + e['testo']; frasi.append(cor); cor = []
            continue
        if e['tipo'] == 'parola': cor.append({'etichetta': e['testo'], 'img': None}); continue
        n = sum(len(f) for f in frasi) + len(cor)
        nome = f'p{i:02d}-{n:02d}.png'; m = 6
        cv2.imwrite(os.path.join(OUT, 'assets', 'schede', nome), img[max(0, e['y'] - m):e['y'] + e['h'] + m, max(0, e['x'] - m):e['x'] + e['w'] + m])
        cor.append({'etichetta': e['etichetta'], 'img': 'assets/schede/' + nome})
    if cor: frasi.append(cor)
    risultato.append({'pagina': i, 'frasi': frasi})
    print(f'p{i:02d}: {len(schede)} schede, {len(frasi)} frasi | ' + ' / '.join(' '.join(c['etichetta'] + c.get('dopo', '') for c in f) for f in frasi)[:230])
json.dump(risultato, open(os.path.join(OUT, 'dati', 'caa.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
