# Esporta il personaggio 3D intero (testa-piedi) in PNG con fondo trasparente, nello stile del reel
# (toni piatti, contorni Freestyle, bagliore arancione).
# Uso in Blender: Text Editor → apri questo file → Run Script (Alt+P). Esporta il fotogramma corrente.
# Da riga di comando: blender -b <file.blend> -P esporta_corpo_intero.py [-- ALTEZZA_PX]
# Uscita: intro/corpo-intero/<nome del .blend>-f<fotogramma>.png (la camera del reel non viene toccata).
import bpy, math, os, sys
from mathutils import Vector

QUI = r'C:\Users\William Casotto\AI Video Editor\produzione\amazon-ergo-video\intro'
ALTEZZA = int(sys.argv[sys.argv.index('--') + 1]) if '--' in sys.argv and len(sys.argv) > sys.argv.index('--') + 1 else 2560
MARGINE = 1.06   # 6% di aria sopra e sotto

sc = bpy.context.scene
dg = bpy.context.evaluated_depsgraph_get()

# ingombro reale del corpo nella posa corrente (mesh deformate dallo scheletro), solo oggetti visibili nel render
lo, hi = Vector((1e9,) * 3), Vector((-1e9,) * 3)
for ob in sc.objects:
    if ob.type != 'MESH' or ob.hide_render: continue
    ev = ob.evaluated_get(dg); me = ev.to_mesh()
    for v in me.vertices:
        p = ob.matrix_world @ v.co
        lo = Vector(map(min, lo, p)); hi = Vector(map(max, hi, p))
    ev.to_mesh_clear()
centro, alto, largo = (lo + hi) / 2, hi.z - lo.z, hi.x - lo.x

# camera frontale come quella del reel (guarda verso +Y), obiettivo 50 mm, distanza per far stare tutto in verticale
dati = bpy.data.cameras.new('corpo_intero'); dati.lens = 50; dati.sensor_fit = 'VERTICAL'; dati.sensor_height = 36
cam = bpy.data.objects.new('camera_corpo_intero', dati); sc.collection.objects.link(cam)
mezzo_fov = math.atan(dati.sensor_height / 2 / dati.lens)
rapporto = max(0.4, min(1.0, largo * MARGINE / (alto * MARGINE)))   # larghezza dell'immagine adatta al corpo
dist = alto * MARGINE / 2 / math.tan(mezzo_fov) + (hi.y - lo.y) / 2
cam.location = (centro.x, centro.y - dist, centro.z); cam.rotation_euler = (math.pi / 2, 0, 0)

vecchia = sc.camera; res = (sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage)
vecchio_file = sc.render.filepath; vecchio_png = (sc.render.image_settings.file_format, sc.render.image_settings.color_mode)
sc.camera = cam
sc.render.resolution_y = ALTEZZA; sc.render.resolution_x = int(round(ALTEZZA * rapporto / 2)) * 2; sc.render.resolution_percentage = 100
sc.render.film_transparent = True
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
nome = os.path.splitext(os.path.basename(bpy.data.filepath))[0] or 'personaggio'
os.makedirs(os.path.join(QUI, 'corpo-intero'), exist_ok=True)
sc.render.filepath = os.path.join(QUI, 'corpo-intero', f'{nome}-f{sc.frame_current:04d}.png')
try:
    bpy.ops.render.render(write_still=True)
    print('PNG salvato:', sc.render.filepath, f'{sc.render.resolution_x}x{sc.render.resolution_y}')
finally:   # rimette la scena com'era: il .blend del reel non cambia
    sc.camera = vecchia; sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = res
    sc.render.filepath = vecchio_file; sc.render.image_settings.file_format, sc.render.image_settings.color_mode = vecchio_png
    bpy.data.objects.remove(cam); bpy.data.cameras.remove(dati)
