# BMW Serie 3 (G20) in studio, con la stessa luce, le stesse camere e lo stesso Dravit Grey della M3 (auto_studio.py).
# Serve per il gancio del reel: «Questa è una BMW Serie 3. Mentre questa è una M3 Competition».
# Modello: «2023 bmw 3 series» by solid3DDD (sketchfab.com/solid3ddd), CC BY 4.0.
# Uso: blender.exe -b -P strumenti/blender/serie3_studio.py -- <uscita>   (SOLO_BLEND=1: solo il file .blend)
import bpy, sys, os
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, QUI)
import kit_blender as kb

uscita = sys.argv[sys.argv.index('--') + 1]
WS = os.path.normpath(os.path.join(QUI, '..', '..'))
CARTELLA = os.path.join(WS, 'produzione', 'risorse', 'modelli', 'bmw-serie3')
HDR = os.path.join(WS, 'produzione', 'risorse', 'hdri', 'neon_photostudio_2k.hdr')

sc = kb.nuova_scena(uscita, 1920, 1080)
# nel modello il muso è verso -X (fari a x = -11): +90° su Z lo porta verso -Y come nella M3. G20: 4,71 m
auto, mesh = kb.importa_auto(os.path.join(CARTELLA, 'bmw_serie3.glb'), 4.71, rot_z=90, nome='serie3')

# vernice: body_color ed exterior_body (argento nel modello) in Dravit Grey, come la M3, perché nel gancio le due
# auto devono «sembrare quasi uguali». Le scagliette vanno in proporzione alla dimensione reale dell'unità locale:
# nella M3 erano 1400 per un'unità di circa 1 cm.
corpo = next(o for o in mesh if any(m and m.name == 'body_color' for m in o.data.materials))
unita = corpo.matrix_world.to_scale().x   # metri per unità locale
for nome in ('body_color', 'exterior_body'):
    kb.vernice_metallizzata(bpy.data.materials[nome], scagliette=1400 * unita / 0.00995)
print('unità locale', round(unita, 5), 'm')

kb.hdri(HDR, forza=1.0, rot_z=40, sfondo_colore=(0.012, 0.012, 0.016))
pav, _ = kb.principled('pavimento', (0.02, 0.02, 0.025), 0.25)
kb.piano('pavimento', 60, 0.0, pav)
kb.luce('softbox', 'AREA', (0, 0, 6), 1500, bersaglio=(0, 0, 0), forma='RECTANGLE', dimensione=6, dimensione_y=2.5)
viste = {'anteriore': ((5.6, -5.2, 1.3), (0, 0.2, 0.65), 40), 'posteriore': ((-5.0, 5.6, 1.5), (0, 0.2, 0.6), 40)}
for nome, (pos, mira, lente) in viste.items():
    kb.camera(pos, mira, lente=lente, nome=nome)
    if not os.environ.get('SOLO_BLEND'):
        sc.render.filepath = os.path.join(uscita, f'serie3-{nome}'); bpy.ops.render.render(write_still=True)
sc.camera = bpy.data.objects['anteriore']
for scr in bpy.data.screens:
    for area in scr.areas:
        for sp in area.spaces:
            if sp.type == 'VIEW_3D':
                sp.shading.type = 'MATERIAL'; sp.shading.use_scene_world = True; sp.shading.use_scene_lights = True
                sp.region_3d.view_perspective = 'CAMERA'; sp.overlay.show_overlays = False
sc.cycles.use_preview_denoising = True; sc.cycles.preview_denoiser = 'OPTIX'; sc.cycles.preview_samples = 64
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(CARTELLA, 'bmw-serie3-studio.blend'), compress=True)
