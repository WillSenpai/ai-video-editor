# Riprese 3D per il reel «iPhone 18 Pro Max a rate» (verticale, solo modello sul bianco, come il reel BMW).
# Costruisce lo studio a ogni avvio (i GLB sono piccoli): telefoni in scala reale, in piedi sul bordo inferiore,
# HDRI di studio + softbox, pavimento «shadow catcher» (resta solo l'ombra di contatto), film trasparente (PNG RGBA):
# il fondo carta si compone in HyperFrames.
# Modelli: «Apple iPhone 18 Pro Max Burgundy 2026» di extraakash (Sketchfab Standard);
#          «iPhone 17 Pro Max» di MajdyModels (CC BY 4.0, credito obbligatorio).
# Uso: blender.exe -b -P produzione/iphone-rate-video/blender/iphone_clip.py -- <uscita> <ripresa> [<ripresa> ...]
#      RISOLUZIONE=720 (lato corto: 720×1280); SOLO=1 rende solo il fotogramma centrale (prova d'inquadratura);
#      PROVA=1 rende viste fisse fronte/retro per capire l'orientamento.
import bpy, sys, os, math, time
from mathutils import Vector
QUI = os.path.dirname(os.path.abspath(__file__))
WS = os.path.normpath(os.path.join(QUI, '..', '..', '..'))
sys.path.insert(0, os.path.join(WS, 'strumenti', 'blender'))
import kit_blender as kb
MOD = os.path.join(QUI, '..', 'modelli_3d')
HDR = os.path.join(WS, 'produzione', 'risorse', 'hdri', 'neon_photostudio_2k.hdr')
ALTEZZA = 0.163   # iPhone 17/18 Pro Max: 163 mm


def importa(glb, nome, rot_z=0.0):
    """Importa un telefono, lo porta a 163 mm di altezza (asse Z), centrato in X/Y e appoggiato a terra."""
    sc = bpy.context.scene
    prima = set(sc.objects)
    bpy.ops.import_scene.gltf(filepath=glb)
    nuovi = [o for o in sc.objects if o not in prima]
    for o in nuovi:
        if o.animation_data: o.animation_data_clear()
    perno = bpy.data.objects.new(nome + '_perno', None); sc.collection.objects.link(perno)   # rotazioni di scena
    radice = bpy.data.objects.new(nome, None); sc.collection.objects.link(radice); radice.parent = perno
    for o in nuovi:
        if o.parent is None: o.parent = radice
    radice.rotation_euler = (0, 0, math.radians(rot_z))
    bpy.context.view_layer.update()
    mesh = [o for o in nuovi if o.type == 'MESH']
    mn, mx = Vector((1e9,) * 3), Vector((-1e9,) * 3)
    for o in mesh:
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c); mn = Vector(map(min, mn, w)); mx = Vector(map(max, mx, w))
    s = ALTEZZA / (mx.z - mn.z)
    radice.scale = (s, s, s)
    radice.location = (-(mn.x + mx.x) / 2 * s, -(mn.y + mx.y) / 2 * s, -mn.z * s)
    bpy.context.view_layer.update()
    print('IMPORT', nome, 'scala', round(s, 5), 'ingombro mm', tuple(round(v * s * 1000, 1) for v in (mx - mn)))
    return perno, mesh


def studio(lato, n):
    sc = kb.nuova_scena(os.path.join(QUI, '_tmp'), lato, round(lato * 16 / 9), fine=n)
    sc.render.film_transparent = True
    sc.render.image_settings.color_mode = 'RGBA'
    w, mapp, bg = kb.hdri(HDR, forza=0.8, rot_z=40, sfondo_trasparente=True)
    # l'HDRI solo per i riflessi (raggi glossy); per tutto il resto un grigio uniforme: niente ombre a strisce dei neon
    nt = w.node_tree; out = next(n for n in nt.nodes if n.bl_idname == 'ShaderNodeOutputWorld')
    lp = nt.nodes.new('ShaderNodeLightPath'); uni = nt.nodes.new('ShaderNodeBackground'); mix = nt.nodes.new('ShaderNodeMixShader')
    uni.inputs['Color'].default_value = (0.9, 0.9, 0.9, 1); uni.inputs['Strength'].default_value = 0.35
    nt.links.new(lp.outputs['Is Glossy Ray'], mix.inputs[0]); nt.links.new(uni.outputs[0], mix.inputs[1]); nt.links.new(bg.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs['Surface'])
    pav, _ = kb.principled('pavimento', (0.8, 0.8, 0.8), 1.0)
    p = kb.piano('pavimento', 4, 0.0, pav)
    p = bpy.data.objects['pavimento']; p.is_shadow_catcher = True
    # softbox grande sopra e un po' davanti: riflesso lungo sul vetro posteriore e sui fianchi
    kb.luce('softbox', 'AREA', (0.0, 0.25, 0.90), 22, bersaglio=(0, 0, 0.08), forma='RECTANGLE', dimensione=1.0, dimensione_y=0.6)   # dietro la camera (retro dei telefoni verso +Y)
    t = kb.luce('taglio', 'AREA', (0.45, -0.3, 0.35), 18, bersaglio=(0, 0, 0.09), forma='RECTANGLE', dimensione=0.12, dimensione_y=0.6)
    t.visible_shadow = False   # solo riflesso sul bordo: le sue ombre facevano strisce sul pavimento
    return sc


# Disposizione: «18» = iPhone 18 Pro Max al centro; «17» = iPhone 17 Pro Max al centro; «duo» = 17 a sinistra, 18 a destra.
# ripresa: (scena, fotogrammi, camera inizio, fine, mira inizio, fine, lente, rotazione del telefono inizio→fine in gradi)
RIPRESE = {   # il telefono occupa circa il 60% dell'altezza e sta sopra le caption (mira bassa = telefono alto)
    'p18_orbita':    ('18', 140, (-0.22, 0.35, 0.115), (0.22, 0.35, 0.115), (0, 0, 0.054), (0, 0, 0.054), 50, (0, 0)),
    'p18_fianco':    ('18', 120, (-0.26, 0.16, 0.10), (-0.30, 0.01, 0.11), (0, 0, 0.075), (0, 0, 0.075), 55, (0, 0)),   # resta sul fianco: davanti il vetro rifletteva una striscia dell'HDRI
    'p18_fotocamere':('18', 150, (-0.10, 0.20, 0.17), (0.04, 0.20, 0.155), (0, 0, 0.130), (0, 0, 0.130), 85, (0, 0)),
    'p17_orbita':    ('17', 110, (0.22, 0.35, 0.115), (-0.22, 0.35, 0.115), (0, 0, 0.054), (0, 0, 0.054), 50, (0, 0)),
    'duo':           ('duo', 120, (-0.04, 0.50, 0.15), (0.04, 0.44, 0.12), (0, 0, 0.062), (0, 0, 0.062), 45, (0, 0)),
    'p18_allontana': ('18', 170, (-0.16, 0.30, 0.11), (-0.55, 1.15, 0.45), (0, 0, 0.066), (0, 0, 0.06), 50, (0, 0)),
}


def morbido(t):
    return 0.5 - 0.5 * math.cos(math.pi * t)


def prepara(disposizione, lato, n):
    sc = studio(lato, n)
    pezzi = {}
    if disposizione in ('18', 'duo', 'prova'):
        pezzi['18'] = importa(os.path.join(MOD, 'apple_iphone_18_pro_max_burgundy_2026.glb'), 'i18')[0]
    if disposizione in ('17', 'duo', 'prova'):
        pezzi['17'] = importa(os.path.join(MOD, 'iphone_17_pro_max.glb'), 'i17', rot_z=float(os.environ.get('ROT17', '90')))[0]
    if 'i18_perno' in bpy.data.objects and 'i17_perno' in bpy.data.objects:
        bpy.data.objects['i17_perno'].location.x = 0.05; bpy.data.objects['i18_perno'].location.x = -0.05   # visto da +Y: 17 a sinistra
    return sc, pezzi


a = sys.argv[sys.argv.index('--') + 1:]
uscita, nomi = a[0], a[1:]
lato = int(os.environ.get('RISOLUZIONE', '720'))
os.makedirs(uscita, exist_ok=True)

if os.environ.get('PROVA'):
    sc, _ = prepara('prova', lato, 1)
    for nome, pos in {'da_piu_y': (0, 0.55, 0.12)}.items():
        kb.camera(pos, (0, 0, 0.082), lente=45, nome=nome)
        sc.render.filepath = os.path.join(uscita, f'prova-{nome}.png'); bpy.ops.render.render(write_still=True)
    sys.exit(0)

for nome in nomi:
    disp, n, p0, p1, b0, b1, lente, rot = RIPRESE[nome]
    sc, pezzi = prepara(disp, lato, n)
    cam = kb.camera(p0, b0, lente=lente, nome='cam_' + nome)
    mira = bpy.data.objects.new('mira_' + nome, None); sc.collection.objects.link(mira)
    cam.constraints.clear()
    tt = cam.constraints.new('TRACK_TO'); tt.target = mira; tt.track_axis = 'TRACK_NEGATIVE_Z'; tt.up_axis = 'UP_Y'
    for f in range(1, n + 1):
        k = morbido((f - 1) / max(1, n - 1))
        cam.location = Vector(p0).lerp(Vector(p1), k); cam.keyframe_insert('location', frame=f)
        mira.location = Vector(b0).lerp(Vector(b1), k); mira.keyframe_insert('location', frame=f)
        for p in pezzi.values():
            p.rotation_euler = (0, 0, math.radians(rot[0] + (rot[1] - rot[0]) * k)); p.keyframe_insert('rotation_euler', frame=f)
    sc.camera = cam
    cartella = os.path.join(uscita, nome); os.makedirs(cartella, exist_ok=True)
    t0 = time.time()
    if os.environ.get('SOLO'):
        sc.frame_set(n // 2); sc.render.filepath = os.path.join(uscita, f'prova-{nome}.png'); bpy.ops.render.render(write_still=True)
    else:
        sc.render.filepath = os.path.join(cartella, 'f'); bpy.ops.render.render(animation=True)
    print('RIPRESA', nome, 'fotogrammi', 1 if os.environ.get('SOLO') else n, 'secondi', round(time.time() - t0, 1), flush=True)
