# Ricetta: materiali PBR da mappe e texture procedurali (3DXMentor, lezioni 19, 21, 66-78).
# Immagine 1 (materiali_pbr-mappe): tre tasselli dello stesso muro (castle_brick_07, Poly Haven, CC0) con una luce radente:
#   sinistra solo colore · centro colore + ruvidità + normal map · destra tutto + displacement (geometria vera, Cycles).
# Immagine 2 (materiali_pbr-procedurali): sei sfere con le texture procedurali Noise, Wave, Checker, Gradient, Magic, Voronoi
#   (White Noise è un valore casuale per ogni punto: utile come grana, non come disegno) (nessuna immagine, coordinate Object).
# Uso: blender.exe -b -P strumenti/blender/ricette/materiali_pbr.py
import sys, os, bpy, math
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(QUI))
import kit_blender as kb

uscita, _ = kb.argomenti(os.path.join(QUI, 'anteprime'))
TEX = os.path.normpath(os.path.join(QUI, '..', '..', '..', 'produzione', 'risorse', 'texture', 'castle_brick_07'))
M = kb.mappe_cartella(TEX)
print('mappe:', {k: os.path.basename(v) for k, v in M.items()})

# ---------------------------------------------------------------- 1 · mappe
sc = kb.nuova_scena(uscita, 1620, 720)
kb.mondo_colore((0.01, 0.01, 0.012))
varianti = [
    ('solo colore', {'colore': M['colore']}, 0.0),
    ('colore + ruvidità + normale', {k: M[k] for k in ('colore', 'ruvidita', 'normale')}, 0.0),
    ('+ displacement', M, 0.12),
]
for i, (nome, mappe, disp) in enumerate(varianti):
    mat, _ = kb.materiale_pbr(nome, mappe, scala=1.0, normale=1.0, displacement=disp, rough=0.8)
    x = (i - 1) * 2.15
    tassello = kb.mesh(nome, [(x - 1, 0, 0), (x + 1, 0, 0), (x + 1, 0, 2), (x - 1, 0, 2)], [(0, 1, 2, 3)], mat,
                       uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
    if disp: kb.suddividi(tassello, 8)
# luce radente da sinistra: fa leggere il rilievo (normal e displacement)
kb.luce('radente', 'AREA', (-6, -0.4, 1.0), 1400, (1.0, 0.92, 0.85), (0, 0, 1.0), dimensione=1.0)
kb.luce('riempimento', 'AREA', (2, -6, 2), 60, (0.8, 0.85, 1.0), (0, 0, 1.0), dimensione=3.0)
kb.camera((0, -7.2, 1.0), (0, 0, 1.0), lente=40)
sc.render.filepath = os.path.join(uscita, 'materiali_pbr-mappe'); bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(uscita, 'materiali_pbr-mappe.blend'), compress=True)

# ---------------------------------------------------------------- 2 · procedurali
sc = kb.nuova_scena(uscita, 1620, 720)
kb.mondo_colore((0.01, 0.01, 0.012))
tipi = [('NOISE', 4, dict(dettaglio=8, rilievo=0.3)), ('WAVE', 3, dict(distorsione=6)), ('CHECKER', 6, {}), ('GRADIENT', 1, {}),
        ('MAGIC', 6, {}), ('VORONOI', 6, dict(rilievo=0.4))]
for i, (t, s, extra) in enumerate(tipi):
    mat, _ = kb.materiale_procedurale(t.lower(), t, scala=s, colori=((0.03, 0.03, 0.05), (0.95, 0.45, 0.15)), **extra)
    kb.sfera(t, 0.55, ((i - 2.5) * 1.25, 0, 0.55), mat=mat)
pav, _ = kb.principled('pavimento', (0.05, 0.05, 0.06), 0.5)
kb.piano('pavimento', 30, 0.0, pav)
kb.luci_tre_punti((0, 0, 0.5), distanza=6.0, altezza=3.0, potenza=900, dimensione=4.0)
kb.camera((0, -11.5, 2.4), (0, 0, 0.5), lente=50)
sc.render.filepath = os.path.join(uscita, 'materiali_pbr-procedurali'); bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(uscita, 'materiali_pbr-procedurali.blend'), compress=True)
