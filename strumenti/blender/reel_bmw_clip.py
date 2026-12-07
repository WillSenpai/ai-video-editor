# Riprese per il reel BMW M3 (verticale). Apre il .blend dello studio già pronto (M3 o Serie 3), aggiunge un movimento
# di camera con andamento morbido (ease in-out) e renderizza i fotogrammi PNG in <uscita>/<ripresa>/f####.png.
# Uso: blender.exe -b -P strumenti/blender/reel_bmw_clip.py -- <uscita> <ripresa> [<ripresa> ...]
#      RISOLUZIONE=720 (lato corto, predefinito 720 → 720×1280; HyperFrames lo porta a 1080×1920)
#      SOLO=1  rende solo il fotogramma centrale (prova di inquadratura)
import bpy, sys, os, math, time
from mathutils import Vector
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, QUI)
WS = os.path.normpath(os.path.join(QUI, '..', '..'))
MOD = os.path.join(WS, 'produzione', 'risorse', 'modelli')
BLEND = {'m3': os.path.join(MOD, 'bmw-m3-g80', 'bmw-m3-studio.blend'), 's3': os.path.join(MOD, 'bmw-serie3', 'bmw-serie3-studio.blend')}

# auto centrata nell'origine, muso verso -Y, lunghezza su Y (circa 4,7-4,8 m), a terra.
# ripresa: (auto, fotogrammi, posizione camera inizio, fine, bersaglio inizio, fine, lente, buio)
RIPRESE = {
    's3_orbita':     ('s3', 90,  (5.0, -6.5, 1.2), (6.4, -4.4, 1.0), (0, -0.2, 0.7), (0, -0.2, 0.7), 30, False),
    'm3_orbita':     ('m3', 120, (5.0, -6.5, 1.2), (6.4, -4.4, 1.0), (0, -0.2, 0.7), (0, -0.2, 0.7), 30, False),
    'm3_basso':      ('m3', 120, (0.7, -7.6, 0.35), (0.4, -5.7, 0.45), (0, -2.0, 0.55), (0, -2.0, 0.6), 38, False),
    'm3_cofano':     ('m3', 170, (1.5, -4.1, 1.35), (-0.7, -4.0, 1.2), (0, -2.1, 0.7), (0, -2.1, 0.7), 45, False),
    'm3_ruota':      ('m3', 90,  (2.5, -2.4, 0.45), (2.3, -0.9, 0.45), (0.85, -1.45, 0.35), (0.85, -1.4, 0.35), 50, False),
    'm3_fianco':     ('m3', 120, (3.8, -2.2, 1.0), (3.8, 2.0, 1.0), (0, -1.0, 0.75), (0, 1.0, 0.75), 30, False),
    'm3_retro':      ('m3', 170, (-3.2, 5.8, 0.55), (-2.5, 5.0, 1.45), (0, 2.0, 0.7), (0, 2.0, 0.75), 32, False),
    'm3_specchietto':('m3', 120, (1.95, -1.65, 1.15), (1.75, -1.15, 1.08), (0.99, -0.48, 0.96), (0.99, -0.5, 0.96), 65, True),
    'm3_diffusore':  ('m3', 190, (-1.5, 5.7, 0.95), (1.2, 5.3, 1.05), (0, 2.3, 0.55), (0, 2.3, 0.6), 40, True),   # carbonio del diffusore
    'm3_finale':     ('m3', 170, (-5.0, -6.2, 1.1), (-6.4, -4.1, 1.0), (0, -0.2, 0.7), (0, -0.2, 0.7), 30, False),  # orbita dall'altro lato
    'm3_allontana':  ('m3', 240, (3.4, -4.4, 1.0), (8.0, -11.0, 2.6), (0, 0, 0.6), (0, 0, 0.6), 32, True),
}

def morbido(t):   # ease in-out (sine)
    return 0.5 - 0.5 * math.cos(math.pi * t)

def buio(sc):
    """Luce da «trappola»: l'HDRI scende al 25%, la softbox si stringe e cala; resta un taglio sul profilo."""
    for n in sc.world.node_tree.nodes:
        if n.bl_idname == 'ShaderNodeBackground': n.inputs['Strength'].default_value *= 0.25
    for o in sc.objects:
        if o.type == 'LIGHT': o.data.energy *= 0.35

a = sys.argv[sys.argv.index('--') + 1:]
uscita, nomi = a[0], a[1:]
lato = int(os.environ.get('RISOLUZIONE', '720'))
for nome in nomi:
    auto, n, p0, p1, b0, b1, lente, scuro = RIPRESE[nome]
    bpy.ops.wm.open_mainfile(filepath=BLEND[auto])
    sc = bpy.context.scene
    import kit_blender as kb   # dopo open_mainfile: i moduli restano, la scena è quella del file
    prefs = bpy.context.preferences.addons['cycles'].preferences
    try:
        prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
        for d in prefs.devices: d.use = True
        sc.cycles.device = 'GPU'
    except Exception: pass
    sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = 0.03; sc.cycles.samples = 64
    sc.cycles.max_bounces = 4; sc.cycles.glossy_bounces = 3; sc.cycles.diffuse_bounces = 2; sc.cycles.transmission_bounces = 2
    sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPTIX'; sc.render.use_persistent_data = True
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = lato, round(lato * 16 / 9), 100
    sc.render.fps = 30; sc.frame_start, sc.frame_end = 1, n
    # il GLB della Serie 3 contiene un'animazione delle portiere (si aprono a metà ripresa): via ogni animazione importata
    for o in sc.objects:
        if o.animation_data: o.animation_data_clear()
    if os.environ.get('SFONDO') == 'bianco':
        # solo il modellino (William, 30/11): niente pavimento né ambiente scuro. Film trasparente (PNG con alfa) e il
        # pavimento diventa un «shadow catcher» che tiene solo l'ombra di contatto; il bianco si compone in HyperFrames
        sc.render.film_transparent = True
        sc.render.image_settings.color_mode = 'RGBA'
        pav = bpy.data.objects.get('pavimento')
        if pav:
            pav.is_shadow_catcher = True
            for m in pav.data.materials:   # opaco: il catcher deve tenere l'ombra, non i riflessi del pavimento lucido
                b = next((n for n in m.node_tree.nodes if n.bl_idname == 'ShaderNodeBsdfPrincipled'), None)
                if b: b.inputs['Roughness'].default_value = 1.0; b.inputs['Specular IOR Level'].default_value = 0.0
    elif scuro: buio(sc)
    cam = bpy.data.objects.new('cam_' + nome, bpy.data.cameras.new('cam_' + nome)); sc.collection.objects.link(cam)
    cam.data.lens = lente; cam.data.sensor_fit = 'AUTO'
    mira = bpy.data.objects.new('mira_' + nome, None); sc.collection.objects.link(mira)
    tt = cam.constraints.new('TRACK_TO'); tt.target = mira; tt.track_axis = 'TRACK_NEGATIVE_Z'; tt.up_axis = 'UP_Y'
    for f in range(1, n + 1):
        k = morbido((f - 1) / max(1, n - 1))
        cam.location = Vector(p0).lerp(Vector(p1), k); cam.keyframe_insert('location', frame=f)
        mira.location = Vector(b0).lerp(Vector(b1), k); mira.keyframe_insert('location', frame=f)
    sc.camera = cam
    cartella = os.path.join(uscita, nome); os.makedirs(cartella, exist_ok=True)
    t0 = time.time()
    if os.environ.get('SOLO'):
        sc.frame_set(n // 2); sc.render.filepath = os.path.join(uscita, f'prova-{nome}.png'); bpy.ops.render.render(write_still=True)
    else:
        sc.render.filepath = os.path.join(cartella, 'f'); bpy.ops.render.render(animation=True)
    print('RIPRESA', nome, 'fotogrammi', 1 if os.environ.get('SOLO') else n, 'secondi', round(time.time() - t0, 1), flush=True)
