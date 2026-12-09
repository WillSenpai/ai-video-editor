# TEMPLATE «oggetto 3D → PNG trasparente» (Blender 4.4, Cycles): importa un GLB, lo mette in posa 3/4 con luci da
# studio (chiave, riempimento, controluce) e lo renderizza su fondo trasparente, pronto da usare come icona reale.
# Uso: blender.exe -b -P oggetto_png.py -- <modello.glb> <uscita.png> [lato_px=1024] [rot_z=-30] [elevazione=18]
import bpy, os, sys, math
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(QUI, '..', '..'))
import kit_blender as kb
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]
glb, png = a[0], a[1]
lato = int(a[2]) if len(a) > 2 else 1024; rz = float(a[3]) if len(a) > 3 else -30; el = float(a[4]) if len(a) > 4 else 18
sc = kb.nuova_scena(os.path.dirname(png), larghezza=lato, altezza=lato, look='AgX - Medium High Contrast')
sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'
kb.mondo_colore((0.35, 0.33, 0.32), 0.6)
r, mesh = kb.importa_auto(glb, 1.0, rot_z=rz, nome='oggetto')
bpy.context.view_layer.update()
mn, mx = Vector((1e9,) * 3), Vector((-1e9,) * 3)
for o in mesh:
    for c in o.bound_box:
        w = o.matrix_world @ Vector(c); mn = Vector(map(min, mn, w)); mx = Vector(map(max, mx, w))
centro = (mn + mx) / 2; raggio = (mx - mn).length / 2
kb.luci_tre_punti(tuple(centro), distanza=3.0, altezza=2.2, potenza=260, dimensione=2.0, colore_controluce=(1, 0.95, 0.9))
d = raggio / math.sin(math.radians(17)) * 1.05
cam = kb.camera((centro.x, centro.y - d * math.cos(math.radians(el)), centro.z + d * math.sin(math.radians(el))), tuple(centro), lente=50)
sc.render.filepath = png
bpy.ops.render.render(write_still=True)
