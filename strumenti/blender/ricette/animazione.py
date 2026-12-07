# Ricetta: animazione in Blender da script (3DXMentor, lezioni 85-91, 104, 108, 109).
# A · animazione-interpolazioni: sei cubi salgono insieme dal fotogramma 1 al 60, ognuno con un'interpolazione diversa
#     (Constant, Linear, Bezier, Back, Bounce, Elastic); fotografati agli stessi istanti mostrano la differenza.
# B · animazione-shape-driver: un cubo diventa una casetta con una shape key; il valore della shape key è guidato da
#     una proprietà personalizzata «forma» di un controllo (driver), che fa anche girare un ingranaggio (0,04 × … come il
#     pozzo del corso, qui 3,14 × forma = mezzo giro).
# C · animazione-camera: due soggetti affacciati; una camera gira attorno lungo un cerchio (Follow Path + Track To) con
#     partenza e arrivo morbidi, poi un marker passa a una seconda camera ravvicinata (cambio camera, lezione 109).
# Uso: blender.exe -b -P strumenti/blender/ricette/animazione.py
import sys, os, bpy, math
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(QUI))
import kit_blender as kb

uscita, _ = kb.argomenti(os.path.join(QUI, 'anteprime'))

def base_scena(fine):
    sc = kb.nuova_scena(uscita, 1620, 720, fine=fine)
    kb.mondo_colore((0.012, 0.012, 0.016))
    pav, _ = kb.principled('pavimento', (0.06, 0.06, 0.07), 0.5)
    kb.piano('pavimento', 40, 0.0, pav)
    return sc

def scatti(nome, fotogrammi):
    sc = bpy.context.scene
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(uscita, nome + '.blend'), compress=True)
    for f in fotogrammi:
        sc.frame_set(f); sc.render.filepath = os.path.join(uscita, f'{nome}-{f:04d}'); bpy.ops.render.render(write_still=True)

# ---------------------------------------------------------------- A · interpolazioni
base_scena(60)
tipi = [('CONSTANT', None), ('LINEAR', None), ('BEZIER', None), ('BACK', 'EASE_OUT'), ('BOUNCE', 'EASE_OUT'), ('ELASTIC', 'EASE_OUT')]
colori = [(0.9, 0.3, 0.1), (0.9, 0.6, 0.1), (0.3, 0.7, 0.3), (0.2, 0.5, 0.9), (0.6, 0.3, 0.9), (0.9, 0.2, 0.5)]
for i, ((t, e), c) in enumerate(zip(tipi, colori)):
    m, _ = kb.principled(t.lower(), c, 0.4)
    x = (i - 2.5) * 1.3
    cubo = kb.unisci(t, [kb.scatola(-0.35, 0.35, -0.35, 0.35, 0, 0.7)], m, smusso=0.05)
    cubo.location.x = x
    kb.anima(cubo, 'location', [(1, 0.0), (60, 2.6)], interpolazione=t, easing=e, indice=2)
kb.luci_tre_punti((0, 0, 1.5), distanza=7, altezza=4, potenza=1200, dimensione=4)
kb.camera((0, -12, 2.2), (0, 0, 1.7), lente=45)
scatti('animazione-interpolazioni', [20, 40, 60])

# ---------------------------------------------------------------- B · shape keys e driver
base_scena(60)
argilla, _ = kb.principled('argilla', (0.85, 0.55, 0.35), 0.45)
casa = kb.unisci('cubo', [kb.scatola(-0.8, 0.8, -0.8, 0.8, 0, 1.6)], argilla)
casa.location.x = -1.5
# shape key «tetto»: i due vertici alti davanti e dietro di sinistra e destra convergono al colmo (cubo → casetta)
k = kb.shape_key(casa, 'tetto', lambda i, p: (0.0, p[1], p[2] + 0.9) if p[2] > 1.5 else None)
ingr_m, _ = kb.principled('ingranaggio', (0.75, 0.75, 0.8), 0.25, 1.0)
denti = [kb.scatola(-0.12, 0.12, -0.1, 0.1, 0.55, 0.95)]
ingr = kb.unisci('ingranaggio', [kb.scatola(-0.6, 0.6, -0.1, 0.1, -0.6, 0.6)] + denti, ingr_m, smusso=0.03)
ingr.location = (1.8, 0, 1.3)
ctrl = kb.controllo('controllo', (0, 0, 3), forma=0.0)
kb.anima(ctrl, '["forma"]', [(1, 0.0), (45, 1.0), (60, 1.0)], interpolazione='BEZIER')
kb.guida(k, 'value', ctrl, '["forma"]', 'v')
kb.guida(ingr, 'rotation_euler', ctrl, '["forma"]', '3.14159 * v', indice=1)
kb.luci_tre_punti((0, 0, 1.0), distanza=6, altezza=3.5, potenza=900, dimensione=3)
kb.camera((0, -9, 2.6), (0, 0, 1.2), lente=45)
scatti('animazione-shape-driver', [1, 25, 50])

# ---------------------------------------------------------------- C · camera su cerchio e cambio camera
base_scena(150)
rosso, _ = kb.principled('rosso', (0.8, 0.15, 0.08), 0.3, **{'Coat Weight': 0.6})
blu, _ = kb.principled('blu', (0.1, 0.3, 0.85), 0.3, **{'Coat Weight': 0.6})
kb.sfera('A', 0.8, (0, -1.3, 0.8), mat=rosso)
kb.sfera('B', 0.8, (0, 1.3, 0.8), mat=blu)
kb.luci_tre_punti((0, 0, 0.8), distanza=7, altezza=4, potenza=1000, dimensione=4)
percorso = kb.cerchio_percorso('percorso', raggio=6.5, centro=(0, 0, 2.2), fotogrammi=120)
giro = kb.camera((0, 0, 0), (0, 0, 0.8), lente=35, nome='camera giro')
kb.camera_su_percorso(giro, percorso, [(1, 0.0), (120, -1.0)], bersaglio=(0, 0, 0.8))   # un giro, lento-veloce-lento
vicina = kb.camera((4.6, -2.6, 1.3), (0, -1.0, 0.85), lente=50, nome='camera vicina', attiva=False)
kb.cambio_camera(1, giro); kb.cambio_camera(121, vicina)
scatti('animazione-camera', [1, 40, 80, 130])
