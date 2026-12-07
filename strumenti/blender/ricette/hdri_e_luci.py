# Ricetta: illuminazione da HDRI e miscela HDRI + luci (3DXMentor, lezioni 59, 60 e 63).
# Tre immagini dello stesso soggetto (sfera cromata e sfera di plastica):
#   hdri_e_luci-1 HDRI con lo sfondo visibile (Poly Haven, Neon Photostudio, CC0), ruotata col nodo Mapping;
#   hdri_e_luci-2 la camera vede un fondo pieno, gli oggetti restano illuminati e riflettono l'HDRI (Is Camera Ray);
#   hdri_e_luci-3 miscela della lezione 63: HDRI attenuata (0,7) + area light larga in alto + due area viola ai lati.
# Uso: blender.exe -b -P strumenti/blender/ricette/hdri_e_luci.py
import sys, os, bpy
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(QUI))
import kit_blender as kb

uscita, _ = kb.argomenti(os.path.join(QUI, 'anteprime'))
HDR = os.path.normpath(os.path.join(QUI, '..', '..', '..', 'produzione', 'risorse', 'hdri', 'neon_photostudio_2k.hdr'))
sc = kb.nuova_scena(uscita, 1080, 1080)
cromo, _ = kb.principled('cromo', (0.9, 0.9, 0.92), 0.08, 1.0)
plastica, _ = kb.principled('plastica', (0.8, 0.18, 0.08), 0.35, 0.0, **{'Coat Weight': 0.5})
kb.sfera('cromo', 0.9, (-1.0, 0, 0.9), mat=cromo)
kb.sfera('plastica', 0.9, (1.0, 0, 0.9), mat=plastica)
pav, _ = kb.principled('pavimento', (0.08, 0.09, 0.12), 0.4, 0.3)   # nel corso: piano blu con Metallic 0,3
kb.piano('pavimento', 30, 0.0, pav)
kb.camera((0, -6.5, 2.0), (0, 0, 0.8), lente=45)

def scatto(nome):
    sc.render.filepath = os.path.join(uscita, nome); bpy.ops.render.render(write_still=True)

kb.hdri(HDR, forza=1.0, rot_z=30)
scatto('hdri_e_luci-1')
kb.hdri(HDR, forza=1.0, rot_z=30, sfondo_colore=(0.01, 0.01, 0.014))
scatto('hdri_e_luci-2')
kb.hdri(HDR, forza=0.7, rot_x=40, rot_z=30, sfondo_colore=(0.01, 0.01, 0.014))
kb.luce('area alto', 'AREA', (0, 0, 4.5), 40 * 6, bersaglio=(0, 0, 0.8), forma='RECTANGLE', dimensione=4.0, dimensione_y=1.5)
for x in (-3.5, 3.5):
    kb.luce(f'area viola {x:+.0f}', 'AREA', (x, 0.8, 2.4), 30 * 6, (0.55, 0.25, 1.0), (0, 0, 0.8), dimensione=1.2)
scatto('hdri_e_luci-3')
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(uscita, 'hdri_e_luci.blend'), compress=True)
