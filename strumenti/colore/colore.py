"""Color grading misurabile per i video del progetto (02-03/12/2026).

Traduce in comandi i quattro tutorial studiati (archiviati nel vault motion-knowledge):
- Ragib Choudhury, masterclass DaVinci Resolve: ordine dei nodi (CST → esposizione/bilanciamento → contrasto →
  saturazione → soggetti → look globale → look finale → CST out → nitidezza/grana); waveform «allungata» senza tagli.
- Ali Lassoued, LUT: tecnica / creativa / pellicola; interpolazione tetraedrica; LUT generate a 33 o 65 punti.
- Gianmarco Capri, LUT di pellicola: ogni LUT ha un ingresso (Kodak 2383 → Cineon log); intensità con il «nodo composto»
  (si mescola con l'immagine prima della conversione, non con il log); la LUT per ultima, poi glow e grana.
- Waqas Qazi, abbinamento a 4 scopi: prima esposizione e contrasto (falso colore in stop), poi colore per fasce
  partendo dalle alte luci (gain), poi medi (gamma), poi ombre (lift); bilanciamento in luce lineare.

Uso (Python di sistema, librerie in .pylib):
  set PYTHONPATH=strumenti\\colore\\.pylib
  python colore.py scopi  <immagine|video> [...] --uscita foglio.jpg [--t 2.0]
  python colore.py abbina --rif <rif> <clip> --lut correzione.cube [--intensita 1] [--zona x,y,w,h]
  python colore.py lut-info <file.cube>
  python colore.py applica <ingresso> <uscita> --lut look.cube [--cineon] [--intensita 0.7] [--grana 4]
Le immagini sono intese in Rec.709 (display, gamma 2.4) come escono da HyperFrames e Blender (vista Standard).
"""
import argparse, json, math, os, re, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
import cv2

LUMA = np.array([0.2126, 0.7152, 0.0722])          # Rec.709
GAMMA = 2.4                                          # BT.1886
GRIGIO = 0.18                                        # grigio medio lineare = 0 stop
CB_CR_PELLE = math.radians(123)                      # skin tone line sul vettorscopio (Cb, Cr)


# ---------------------------------------------------------------- lettura
def leggi(percorso, t=None):
    """Immagine RGB float 0-1 (display). Per un video estrae il fotogramma al tempo t (default metà)."""
    p = str(percorso)
    if Path(p).suffix.lower() in ('.png', '.jpg', '.jpeg', '.tif', '.tiff', '.webp'):
        im = cv2.imread(p, cv2.IMREAD_UNCHANGED)
        if im is None: raise SystemExit(f'non leggo {p}')
        if im.ndim == 2: im = cv2.cvtColor(im, cv2.COLOR_GRAY2BGR)
        if im.shape[2] == 4: im = im[:, :, :3]
        mx = 65535.0 if im.dtype == np.uint16 else 255.0
        return im[:, :, ::-1].astype(np.float32) / mx
    if t is None:
        d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout or 2)
        t = d / 2
    with tempfile.TemporaryDirectory() as td:
        out = os.path.join(td, 'f.png')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(t), '-i', p, '-frames:v', '1',
                        '-vf', 'scale=in_color_matrix=auto:out_color_matrix=bt709,format=rgb48le', out], check=True)
        return leggi(out)


def lineare(rgb): return np.power(np.clip(rgb, 0, 1), GAMMA)
def display(lin): return np.power(np.clip(lin, 0, 1), 1 / GAMMA)
def luma(lin): return lin @ LUMA


def ridimensiona(im, lato=480):
    h, w = im.shape[:2]; s = lato / max(h, w)
    return cv2.resize(im, (max(1, int(w * s)), max(1, int(h * s))), interpolation=cv2.INTER_AREA)


# ---------------------------------------------------------------- misure
def fasce(Y):
    """Ombre, medi, alte luci per quantili di luminanza dell'immagine stessa (25% / 50% / 25%)."""
    q25, q75 = np.quantile(Y, [0.25, 0.75])
    return Y <= q25, (Y > q25) & (Y < q75), Y >= q75


def misura(rgb):
    lin = lineare(rgb); Y = luma(lin).ravel(); px = lin.reshape(-1, 3)
    stop = np.log2(np.maximum(Y, 1e-6) / GRIGIO)
    m = {'stop_p05': float(np.quantile(stop, .05)), 'stop_p50': float(np.quantile(stop, .5)), 'stop_p95': float(np.quantile(stop, .95)),
         'neri_tagliati_%': float((rgb.max(-1) <= 1 / 255).mean() * 100), 'bianchi_tagliati_%': float((rgb.min(-1) >= 254 / 255).mean() * 100)}
    for nome, sel in zip(('ombre', 'medi', 'alte'), fasce(Y)):
        c = px[sel]; y = Y[sel]
        rap = np.log(np.maximum(c, 1e-6) / np.maximum(y[:, None], 1e-6)).mean(0) if len(c) else np.zeros(3)
        m[f'dominante_{nome}'] = [round(float(v), 4) for v in rap]          # log(R/Y), log(G/Y), log(B/Y): 0 = neutro
    return m


# ---------------------------------------------------------------- scopi (disegnati con NumPy/OpenCV)
FALSO = [(-6, (60, 0, 50)), (-5, (110, 0, 80)), (-4, (110, 60, 30)), (-3, (140, 120, 30)), (-2, (40, 120, 30)), (-1, (60, 180, 40)),
         (0, (128, 128, 128)), (1, (40, 170, 160)), (2, (60, 170, 200)), (3, (130, 200, 230)), (4, (90, 60, 210)), (5, (120, 90, 230)), (6, (160, 140, 250))]


def falso_colore(rgb):
    stop = np.round(np.log2(np.maximum(luma(lineare(rgb)), 1e-6) / GRIGIO)).clip(-6, 6).astype(int)
    out = np.zeros(rgb.shape, np.uint8)
    for s, bgr in FALSO: out[stop == s] = bgr
    return out


def parade(rgb, alto=256, largo=384):
    small = cv2.resize(rgb, (largo // 3, max(8, int(rgb.shape[0] * (largo // 3) / rgb.shape[1]))), interpolation=cv2.INTER_AREA)
    tela = np.zeros((alto, largo, 3), np.float32)
    for c, bgr in enumerate(((0, 0, 1), (0, 1, 0), (1, 0, 0))):
        v = small[:, :, c]; h, w = v.shape
        for x in range(w):
            col = np.bincount((np.clip(v[:, x], 0, 1) * (alto - 1)).astype(int), minlength=alto)[::-1]
            tela[:, c * w + x] += np.outer(np.minimum(col / max(1, h) * 25, 1), bgr)
    tela = (np.clip(tela, 0, 1) * 255).astype(np.uint8)
    for y in (0, alto // 4, alto // 2, 3 * alto // 4, alto - 1): cv2.line(tela, (0, y), (largo, y), (60, 60, 60), 1)
    return tela


def vettorscopio(rgb, sel, lato=200, titolo=''):
    px = rgb.reshape(-1, 3)[sel.ravel()]
    tela = np.zeros((lato, lato, 3), np.uint8); c = lato // 2; r = int(lato * 0.45)
    cv2.circle(tela, (c, c), r, (70, 70, 70), 1); cv2.line(tela, (c, 0), (c, lato), (40, 40, 40), 1); cv2.line(tela, (0, c), (lato, c), (40, 40, 40), 1)
    cv2.line(tela, (c, c), (int(c + r * math.cos(CB_CR_PELLE)), int(c - r * math.sin(CB_CR_PELLE))), (60, 120, 200), 1)   # skin tone line
    if len(px):
        y = px @ LUMA; cb = (px[:, 2] - y) / 1.8556; cr = (px[:, 0] - y) / 1.5748
        gx = np.clip((c + cb * r * 6).astype(int), 0, lato - 1); gy = np.clip((c - cr * r * 6).astype(int), 0, lato - 1)   # ingrandito: le immagini reali stanno vicino al centro
        acc = np.zeros((lato, lato), np.float32); np.add.at(acc, (gy, gx), 1)
        acc = np.log1p(acc) / max(1e-6, np.log1p(acc).max())
        tela = np.maximum(tela, (np.dstack([acc] * 3) * 255).astype(np.uint8))
    cv2.putText(tela, titolo, (6, 16), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (200, 200, 200), 1, cv2.LINE_AA)
    return tela


def riga_scopi(rgb, etichetta):
    small = ridimensiona(rgb, 400)
    Y = luma(lineare(small)); o, m, a = fasce(Y)
    img = (small[:, :, ::-1] * 255).astype(np.uint8); fc = falso_colore(small)
    h = 256
    def alto(x): return cv2.resize(x, (int(x.shape[1] * h / x.shape[0]), h), interpolation=cv2.INTER_AREA)
    vs = np.vstack([np.hstack([vettorscopio(small, a, 128, 'alte'), vettorscopio(small, m, 128, 'medi')]),
                    np.hstack([vettorscopio(small, o, 128, 'ombre'), np.zeros((128, 128, 3), np.uint8)])])
    riga = np.hstack([alto(img), alto(fc), parade(small, h, 384), vs])
    cv2.putText(riga, etichetta, (8, 22), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2, cv2.LINE_AA)
    return riga


def foglio(righe, uscita):
    w = max(r.shape[1] for r in righe)
    righe = [np.hstack([r, np.zeros((r.shape[0], w - r.shape[1], 3), np.uint8)]) if r.shape[1] < w else r for r in righe]
    cv2.imwrite(str(uscita), np.vstack(righe), [cv2.IMWRITE_JPEG_QUALITY, 90])


# ---------------------------------------------------------------- abbinamento (Qazi, in luce lineare)
def zona(rgb, z):
    if not z: return rgb
    x, y, w, h = (float(v) for v in z.split(','))
    H, W = rgb.shape[:2]
    return rgb[int(y * H):int((y + h) * H), int(x * W):int((x + w) * W)]


def calcola_correzione(rif, clip, intensita=1.0, soglia_stop=-5.0):
    """Correzione per canale come funzione della luminanza (log): T = tono (esposizione e contrasto), D = colore per fasce.
    Ritorna i punti di ancoraggio in log-luminanza della clip; tra un punto e l'altro si interpola, fuori si tiene il valore.
    Si misurano solo i pixel sopra soglia_stop (default -5 stop): il nero di fondo non dice niente sull'esposizione
    e, se occupa metà del quadro, sposterebbe la mediana sul fondale invece che sul soggetto (Qazi abbina le zone chiave)."""
    la, lb = lineare(rif).reshape(-1, 3), lineare(clip).reshape(-1, 3)
    def utili(px):
        Y = luma(px); sel = Y > GRIGIO * 2 ** soglia_stop
        return (px[sel], Y[sel]) if sel.sum() > 500 else (px, Y)
    (la, Ya), (lb, Yb) = utili(la), utili(lb)
    qs = [0.05, 0.25, 0.5, 0.75, 0.95]
    xa, xb = np.log(np.maximum(np.quantile(Ya, qs), 1e-5)), np.log(np.maximum(np.quantile(Yb, qs), 1e-5))
    # 1) esposizione e contrasto: le quantili della clip vanno verso quelle del riferimento; pendenza limitata 0.6-1.6
    esp = xa[2] - xb[2]
    pend = np.clip(np.diff(xa) / np.maximum(np.diff(xb), 1e-4), 0.6, 1.6)   # contrasto per tratto, limitato
    y = np.empty(5); y[2] = xa[2]                                            # si parte dalla mediana (esposizione)
    for i in (3, 4): y[i] = y[i - 1] + pend[i - 1] * (xb[i] - xb[i - 1])
    for i in (1, 0): y[i] = y[i + 1] - pend[i] * (xb[i + 1] - xb[i])
    tono_lim = y - xb
    # 2) colore per fasce: differenza di dominante (log c/Y) tra riferimento e clip, limitata a ±0.15 (circa ±15%)
    ancore, D = [], []
    for sa, sb in zip(fasce(Ya), fasce(Yb)):
        da = np.log(np.maximum(la[sa], 1e-6) / np.maximum(Ya[sa, None], 1e-6)).mean(0)
        db = np.log(np.maximum(lb[sb], 1e-6) / np.maximum(Yb[sb, None], 1e-6)).mean(0)
        d = np.clip(da - db, -0.15, 0.15); d -= np.log(np.exp(d) @ LUMA)   # non cambia la luminanza
        ancore.append(float(np.log(max(np.mean(Yb[sb]), 1e-5)))); D.append(d)
    return {'x_tono': xb.tolist(), 'tono': (tono_lim * intensita).tolist(), 'x_colore': ancore, 'colore': (np.array(D) * intensita).tolist(),
            'esposizione_stop': float(esp / math.log(2) * intensita)}


def applica_correzione(lin, k):
    Y = np.maximum(luma(lin), 1e-6); x = np.log(Y)
    T = np.interp(x, k['x_tono'], k['tono'])
    D = np.stack([np.interp(x, k['x_colore'], np.array(k['colore'])[:, c]) for c in range(3)], -1)
    out = lin * np.exp(T[..., None] + D)
    # spalla morbida sulle alte luci: sopra il ginocchio la luminanza si piega verso 1 invece di tagliarsi (Ragib: niente bianchi bruciati)
    G = 0.7; Yo = luma(out); sopra = Yo > G
    Yn = np.where(sopra, G + (1 - G) * np.tanh((Yo - G) / (1 - G)), Yo)
    return out * (Yn / np.maximum(Yo, 1e-6))[..., None]


def scrivi_cube(funzione, percorso, n=33, titolo='correzione'):
    """Valuta una funzione display→display su una griglia n³ e scrive una LUT .cube (rosso più veloce)."""
    g = np.linspace(0, 1, n, dtype=np.float32)
    b, gg, r = np.meshgrid(g, g, g, indexing='ij')
    rgb = np.stack([r, gg, b], -1).reshape(-1, 3)
    out = np.clip(funzione(rgb), 0, 1)
    with open(percorso, 'w', encoding='ascii', newline='\n') as f:
        f.write(f'TITLE "{titolo}"\n# INPUT: Rec.709 display (gamma 2.4); OUTPUT: Rec.709 display\nLUT_3D_SIZE {n}\nDOMAIN_MIN 0 0 0\nDOMAIN_MAX 1 1 1\n')
        f.writelines(f'{v[0]:.6f} {v[1]:.6f} {v[2]:.6f}\n' for v in out)


def leggi_cube(percorso):
    testo = Path(percorso).read_text(encoding='latin-1').splitlines()
    info = {'titolo': None, 'dimensione': None, 'tipo': None, 'commenti': [], 'dominio': None}
    for r in testo[:60]:
        s = r.strip()
        if s.startswith('#'): info['commenti'].append(s[1:].strip())
        elif s.upper().startswith('TITLE'): info['titolo'] = s[5:].strip().strip('"')
        elif s.upper().startswith('LUT_3D_SIZE'): info['dimensione'], info['tipo'] = int(s.split()[1]), '3D'
        elif s.upper().startswith('LUT_1D_SIZE'): info['dimensione'], info['tipo'] = int(s.split()[1]), '1D'
        elif s.upper().startswith('DOMAIN_MAX'): info['dominio'] = s
    testi = ' '.join([info['titolo'] or ''] + info['commenti']).lower()
    info['ingresso'] = next((nome for chiave, nome in [('cineon', 'Cineon Film Log'), ('log-c', 'ARRI LogC'), ('logc', 'ARRI LogC'), ('s-log3', 'Sony S-Log3'),
                             ('slog3', 'Sony S-Log3'), ('davinci wide', 'DaVinci Wide Gamut / Intermediate'), ('dwg', 'DaVinci Wide Gamut / Intermediate'),
                             ('rec.709', 'Rec.709'), ('rec709', 'Rec.709'), ('709', 'Rec.709')] if chiave in testi), None)
    return info


def cineon_1d(percorso, n=4096):
    """LUT 1D Rec.709 display → Cineon film log (685/95, 0,002 densità per codice, gamma negativa 0,6)."""
    v = np.linspace(0, 1, n)
    lin = np.power(v, GAMMA); bo = 10 ** ((95 - 685) * 0.002 / 0.6)
    code = (685 + 300 * np.log10(lin * (1 - bo) + bo)) / 1023
    with open(percorso, 'w', encoding='ascii', newline='\n') as f:
        f.write(f'TITLE "Rec709 to Cineon"\nLUT_1D_SIZE {n}\n'); f.writelines(f'{c:.6f} {c:.6f} {c:.6f}\n' for c in np.clip(code, 0, 1))


TAG = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv']


def ffmpeg_applica(ingresso, uscita, lut, cineon=False, intensita=1.0, grana=0, fps=None):
    """Panino: [Rec.709 → Cineon] → LUT (tetraedrica) → mescola con l'immagine PRIMA del panino (nodo composto) → grana → BT.709."""
    lut_f = str(lut).replace('\\', '/').replace(':', '\\:')
    catena = []
    if cineon:
        with tempfile.NamedTemporaryFile('w', suffix='.cube', delete=False) as t: cin = t.name
        cineon_1d(cin); cin_f = cin.replace('\\', '/').replace(':', '\\:')
        catena.append(f"lut1d=file='{cin_f}'")
    catena.append(f"lut3d=file='{lut_f}':interp=tetrahedral")
    if intensita < 1:
        filtro = f"[0:v]format=gbrpf32le,split[a][b];[b]{','.join(catena)}[c];[a][c]blend=all_expr='A*(1-{intensita})+B*{intensita}'"
    else:
        filtro = f"[0:v]format=gbrpf32le,{','.join(catena)}"
    if grana: filtro += f",noise=alls={grana}:allf=t"
    filtro += (",scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv"
               if str(uscita).endswith('.mp4') else ",format=rgb24")
    cmd = ['ffmpeg', '-v', 'error', '-y'] + (['-framerate', str(fps)] if fps else []) + ['-i', str(ingresso), '-filter_complex', filtro]
    cmd += (['-c:v', 'libx264', '-crf', '16', '-preset', 'slow'] + TAG + ['-movflags', '+faststart'] if str(uscita).endswith('.mp4') else ['-frames:v', '1'])
    subprocess.run(cmd + [str(uscita)], check=True)


# ---------------------------------------------------------------- comandi
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest='cmd', required=True)
    s = sp.add_parser('scopi'); s.add_argument('file', nargs='+'); s.add_argument('--uscita', required=True); s.add_argument('--t', type=float)
    a = sp.add_parser('abbina'); a.add_argument('--rif', required=True); a.add_argument('clip'); a.add_argument('--lut', required=True)
    a.add_argument('--intensita', type=float, default=1.0); a.add_argument('--zona', help='zona chiave nel riferimento e nella clip, x,y,w,h in frazioni'); a.add_argument('--zona-rif'); a.add_argument('--zona-clip'); a.add_argument('--soglia-stop', type=float, default=-5.0); a.add_argument('--t', type=float); a.add_argument('--n', type=int, default=33)
    i = sp.add_parser('lut-info'); i.add_argument('file')
    p = sp.add_parser('applica'); p.add_argument('ingresso'); p.add_argument('uscita'); p.add_argument('--lut', required=True)
    p.add_argument('--cineon', action='store_true'); p.add_argument('--intensita', type=float, default=1.0); p.add_argument('--grana', type=int, default=0); p.add_argument('--fps', type=float)
    m = sp.add_parser('misura'); m.add_argument('file'); m.add_argument('--t', type=float)
    a_ = ap.parse_args()
    if a_.cmd == 'scopi':
        foglio([riga_scopi(leggi(f, a_.t), Path(f).parent.name if Path(f).stem.startswith('f0') else Path(f).stem) for f in a_.file], a_.uscita); print('foglio:', a_.uscita)
    elif a_.cmd == 'misura':
        print(json.dumps(misura(leggi(a_.file, a_.t)), indent=1))
    elif a_.cmd == 'abbina':
        rif, clip = leggi(a_.rif, a_.t), leggi(a_.clip, a_.t)
        k = calcola_correzione(zona(rif, a_.zona_rif or a_.zona), zona(clip, a_.zona_clip or a_.zona), a_.intensita, a_.soglia_stop)
        scrivi_cube(lambda rgb: display(applica_correzione(lineare(rgb), k)), a_.lut, a_.n, f'abbina {Path(a_.clip).parent.name} a {Path(a_.rif).parent.name}')
        Path(a_.lut).with_suffix('.json').write_text(json.dumps(k, indent=1), encoding='utf-8')
        prima, dopo = misura(rif), misura(display(applica_correzione(lineare(clip), k)))
        print(json.dumps({'esposizione_stop': round(k['esposizione_stop'], 2), 'riferimento': prima, 'clip_corretta': dopo, 'clip_prima': misura(clip)}, indent=1))
    elif a_.cmd == 'lut-info':
        info = leggi_cube(a_.file); print(json.dumps(info, indent=1, ensure_ascii=False))
        if not info['ingresso']: print('ATTENZIONE: la LUT non dichiara il suo ingresso: non usarla «a caso» (vedi la nota sulle LUT nel vault).', file=sys.stderr)
    elif a_.cmd == 'applica':
        ing = leggi_cube(a_.lut)['ingresso']
        if a_.cineon and ing and ing != 'Cineon Film Log':
            raise SystemExit(f'la LUT si aspetta «{ing}», non Cineon: togli --cineon (con l\'ingresso sbagliato l\'immagine si slava o si brucia)')
        if not a_.cineon and ing == 'Cineon Film Log':
            raise SystemExit('la LUT si aspetta Cineon Film Log: aggiungi --cineon (il «panino» di conversione prima della LUT di pellicola)')
        if not ing: print('ATTENZIONE: la LUT non dichiara il suo ingresso; controlla il risultato sugli scopi.', file=sys.stderr)
        ffmpeg_applica(a_.ingresso, a_.uscita, a_.lut, a_.cineon, a_.intensita, a_.grana, a_.fps); print('ok:', a_.uscita)


if __name__ == '__main__':
    main()
