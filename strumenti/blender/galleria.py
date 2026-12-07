# Apertura del trailer «Claude» in Blender (Cycles): galleria d'arte sui riferimenti di William
# (riferimenti/Art_gallery_*.jpg). Corridoio lungo e simmetrico, parquet a spina, passatoia di velluto rosso con filetti
# d'oro, boiserie scura, binari di faretti, 20 quadri verticali con cornice d'oro arrotondata che mostrano in ciclo le
# animazioni della libreria (clip video sulle tele, ognuna sfalsata), foschia per i coni di luce.
# Racconto (372 fotogrammi, 30 fps = battute 0-8 del trailer):
#   1-93    buio; «ALL'INIZIO, / IL BUIO.» in 3D appena toccato da una luce; la camera avanza e lo attraversa
#   93-234  la scintilla: faretti e quadri si accendono in sequenza; «POI, UNA / SCINTILLA.» illuminato
#   234-372 carrello lungo il tappeto, poi la camera gira verso l'ultimo quadro e ci entra (stacco su «PRENDE FORMA.»)
# Uso: blender.exe -b -P strumenti/blender/galleria.py -- <cartella_uscita> [fotogrammi,singoli]
#      BL_PROFILO=veloce (default) | pieno
import bpy, sys, math, os, random

arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
QUI = os.path.dirname(os.path.abspath(__file__))
WS = os.path.normpath(os.path.join(QUI, '..', '..'))
uscita = arg[0] if arg else os.path.join(QUI, 'galleria')
solo = [int(x) for x in arg[1].split(',')] if len(arg) > 1 else None
QUADRI = os.path.join(WS, 'produzione', 'showreel-hf', 'assets', 'blender', 'quadri')
FONT = os.path.join(WS, 'motion-knowledge', 'runtimes', 'hyperframes', 'three', 'fonts', 'ArchivoBlack-Regular.ttf')
FINE = 372
LARG, ALT, LUNG = 4.0, 3.6, 44.0          # corridoio (m): x da -2 a 2, z da 0 a 3,6, y da +4 a -40
PASSO, Y0 = 3.4, -3.0                     # quadri: uno ogni 3,4 m a partire da y = -3
N_QUADRI = 10                             # per lato
ACCENSIONE = 100                          # primo fotogramma della scintilla; poi una coppia di quadri ogni 9 fotogrammi
rnd = random.Random(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
for tipo in ('OPTIX', 'CUDA', 'HIP'):
    try:
        prefs.compute_device_type = tipo; prefs.get_devices()
        if any(d.type == tipo for d in prefs.devices):
            for d in prefs.devices: d.use = True
            sc.cycles.device = 'GPU'; print('Cycles su GPU:', tipo); break
    except Exception: pass
PROFILO = os.environ.get('BL_PROFILO', 'veloce')
if PROFILO == 'veloce':
    sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = 0.03; sc.cycles.samples = 64
    sc.cycles.max_bounces = 4; sc.cycles.glossy_bounces = 3; sc.cycles.diffuse_bounces = 2; sc.cycles.transmission_bounces = 2
    sc.cycles.caustics_reflective = sc.cycles.caustics_refractive = False
    sc.render.use_persistent_data = True
else:
    sc.cycles.samples = 160; sc.cycles.max_bounces = 8
sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPTIX'; sc.cycles.denoising_use_gpu = True
sc.cycles.volume_bounces = 0; sc.cycles.volume_step_rate = 6
sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
sc.render.fps = 30
sc.frame_start, sc.frame_end = 1, FINE
sc.render.image_settings.file_format = 'PNG'
sc.render.filepath = os.path.join(uscita, 'f')
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Medium High Contrast'
sc.view_settings.exposure = 0.8
print('Profilo:', PROFILO)

# ---------------------------------------------------------------- utilità
def principled(nome, colore=(0.5, 0.5, 0.5), rough=0.5, metal=0.0, **extra):
    m = bpy.data.materials.new(nome); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()   # Blender in italiano: i nodi predefiniti hanno nomi tradotti, si ricreano
    b = nt.nodes.new('ShaderNodeBsdfPrincipled'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(b.outputs[0], o.inputs[0])
    b.inputs['Base Color'].default_value = (*colore, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    for k, v in extra.items(): b.inputs[k].default_value = v
    return m, b

def mesh(nome, vert, facce, mat=None, uv=None, liscia=False):
    me = bpy.data.meshes.new(nome); me.from_pydata(vert, [], facce)   # bpy.ops.mesh in -b non crea nulla: dati diretti
    if uv:
        lay = me.uv_layers.new()
        for p in me.polygons:
            for li, vi in zip(p.loop_indices, p.vertices): lay.data[li].uv = uv[vi]
    if liscia:
        for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new(nome, me); sc.collection.objects.link(ob)
    if mat: me.materials.append(mat)
    return ob

def scatola(x0, x1, y0, y1, z0, z1):
    v = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return v, f

def unisci(nome, scatole, mat, smusso=0.0):
    vert, facce = [], []
    for v, f in scatole:
        o = len(vert); vert += v; facce += [tuple(i + o for i in q) for q in f]
    ob = mesh(nome, vert, facce, mat)
    if smusso:
        b = ob.modifiers.new('smusso', 'BEVEL'); b.width = smusso; b.segments = 3; b.limit_method = 'ANGLE'
    return ob

def anima(socket_o_dato, attr, chiavi):
    for f, v in chiavi:
        setattr(socket_o_dato, attr, v); socket_o_dato.keyframe_insert(attr, frame=f)

# ---------------------------------------------------------------- mondo: quasi nero con foschia leggera (coni di luce)
w = bpy.data.worlds.new('mondo'); sc.world = w; w.use_nodes = True; w.color = (0.0008, 0.0008, 0.001)
nt = w.node_tree; nt.nodes.clear()
bg = nt.nodes.new('ShaderNodeBackground'); vol = nt.nodes.new('ShaderNodeVolumePrincipled'); out = nt.nodes.new('ShaderNodeOutputWorld')
out.is_active_output = True
nt.links.new(bg.outputs[0], out.inputs['Surface']); nt.links.new(vol.outputs[0], out.inputs['Volume'])
bg.inputs[0].default_value = (0.0008, 0.0008, 0.001, 1)
vol.inputs['Density'].default_value = 0.014
vol.inputs['Color'].default_value = (0.9, 0.85, 0.8, 1)

# ---------------------------------------------------------------- pavimento a spina (chevron) di legno scuro lucido
legno, bl = principled('parquet', rough=0.22, **{'Coat Weight': 0.5, 'Coat Roughness': 0.12})
lnt = legno.node_tree
attr = lnt.nodes.new('ShaderNodeVertexColor'); attr.layer_name = 'doga'
rum = lnt.nodes.new('ShaderNodeTexNoise'); rum.inputs['Scale'].default_value = 60; rum.inputs['Detail'].default_value = 8
coord = lnt.nodes.new('ShaderNodeTexCoord'); mapp = lnt.nodes.new('ShaderNodeMapping'); mapp.inputs['Scale'].default_value = (1, 14, 1)
lnt.links.new(coord.outputs['Object'], mapp.inputs[0]); lnt.links.new(mapp.outputs[0], rum.inputs[0])
mix = lnt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 0.35
lnt.links.new(attr.outputs['Color'], mix.inputs[6]); lnt.links.new(rum.outputs['Color'], mix.inputs[7])
lnt.links.new(mix.outputs[2], bl.inputs['Base Color'])
COL, H = 0.36, 0.11 * math.sqrt(2)        # larghezza della colonna e altezza della doga lungo y
vert, facce, colori = [], [], []
nc = int(LARG / COL) + 1
for j in range(nc):
    x0 = -LARG / 2 + j * COL; s = 1 if j % 2 == 0 else -1
    y = 4.0
    while y > -LUNG:
        o = len(vert)
        vert += [(x0, y, 0), (x0 + COL, y + s * COL, 0), (x0 + COL, y + s * COL - H, 0), (x0, y - H, 0)]
        facce.append((o, o + 3, o + 2, o + 1))
        t = rnd.uniform(0.75, 1.15); c = (0.09 * t, 0.045 * t, 0.02 * t, 1)
        colori.append(c)
        y -= H
pav = mesh('parquet', vert, facce, legno)
cl = pav.data.color_attributes.new('doga', 'FLOAT_COLOR', 'CORNER')
for p, c in zip(pav.data.polygons, colori):
    for li in p.loop_indices: cl.data[li].color = c

# passatoia di velluto rosso con filetti d'oro
velluto, bv = principled('velluto', (0.30, 0.008, 0.012), 0.85, **{'Sheen Weight': 1.0, 'Sheen Roughness': 0.35})
bv.inputs['Sheen Tint'].default_value = (1.0, 0.35, 0.35, 1)
oro, _ = principled('oro', (0.85, 0.62, 0.28), 0.22, 1.0)
unisci('passatoia', [scatola(-0.8, 0.8, -LUNG, 4, 0.0, 0.012)], velluto)
unisci('filetti', [scatola(-0.70, -0.675, -LUNG, 4, 0.012, 0.016), scatola(0.675, 0.70, -LUNG, 4, 0.012, 0.016)], oro)

# pareti antracite con boiserie, battiscopa, cornice; soffitto
antracite, _ = principled('antracite', (0.016, 0.016, 0.018), 0.65)
for lato in (-1, 1):
    x = lato * LARG / 2
    mesh(f'parete{lato}', [(x, 4, 0), (x, -LUNG, 0), (x, -LUNG, ALT), (x, 4, ALT)], [(0, 1, 2, 3)], antracite)
    xi = x - lato * 0.03                   # rilievi 3 cm verso l'interno
    sc_ = [scatola(min(x, xi), max(x, xi), -LUNG, 4, 0, 0.16), scatola(min(x, xi), max(x, xi), -LUNG, 4, ALT - 0.12, ALT)]
    for i in range(N_QUADRI + 2):          # riquadri in rilievo dietro ogni quadro
        yc = Y0 - (i - 1) * PASSO + PASSO / 2
        y0, y1, z0, z1, t = yc - PASSO * 0.42, yc + PASSO * 0.42, 0.35, ALT - 0.35, 0.035
        for a in ((y0, y1, z0, z0 + t), (y0, y1, z1 - t, z1), (y0, y0 + t, z0, z1), (y1 - t, y1, z0, z1)):
            sc_.append(scatola(min(x, xi), max(x, xi), a[0], a[1], a[2], a[3]))
    unisci(f'boiserie{lato}', sc_, antracite)
mesh('soffitto', [(-2, 4, ALT), (2, 4, ALT), (2, -LUNG, ALT), (-2, -LUNG, ALT)], [(0, 1, 2, 3)], antracite)
fondo_m, fb = principled('fondo', (0, 0, 0), 1.0)
fb.inputs['Emission Color'].default_value = (1.0, 0.75, 0.5, 1); fb.inputs['Emission Strength'].default_value = 0.0
mesh('porta di luce', [(-0.9, -LUNG + 0.05, 0), (0.9, -LUNG + 0.05, 0), (0.9, -LUNG + 0.05, 2.6), (-0.9, -LUNG + 0.05, 2.6)], [(0, 1, 2, 3)], fondo_m)
anima(fb.inputs['Emission Strength'], 'default_value', [(1, 0.0), (ACCENSIONE + 90, 0.0), (ACCENSIONE + 130, 1.6)])

# ---------------------------------------------------------------- quadri, cornici, faretti
clip = sorted(f for f in os.listdir(QUADRI) if f.endswith('.mp4'))
if not clip: raise SystemExit('mancano le clip dei quadri in ' + QUADRI)
binari, faretti_vis = [], []
lampada_m, lb = principled('lampada', (0.02, 0.02, 0.02), 0.4, 0.6)
bulbo_m, bb = principled('bulbo', (0, 0, 0), 1.0)
bb.inputs['Emission Color'].default_value = (1.0, 0.85, 0.65, 1); bb.inputs['Emission Strength'].default_value = 0.0
anima(bb.inputs['Emission Strength'], 'default_value', [(1, 0.0), (ACCENSIONE - 1, 0.0), (ACCENSIONE + 12, 60.0)])
CW, CH, CZ = 1.3, 2.3, 1.8            # tela verticale 9:16 e altezza del centro
ultimo = None
for lato in (-1, 1):
    x = lato * (LARG / 2 - 0.07)
    binari.append(scatola(lato * 1.32 - 0.025, lato * 1.32 + 0.025, -LUNG, 4, ALT - 0.06, ALT - 0.02))
    for i in range(N_QUADRI):
        yc = Y0 - i * PASSO
        k = (i * 2 + (0 if lato < 0 else 1)) % len(clip)
        if lato > 0 and i == N_QUADRI - 3: k = clip.index('q01.mp4')   # il quadro in cui si entra: testo cromato, raccordo con «PRENDE FORMA.»
        nome = f'quadro {lato:+d} {i}'
        # tela: emissione da clip video in ciclo, inizio sfalsato
        mt = bpy.data.materials.new(nome); mt.use_nodes = True; tnt = mt.node_tree; tnt.nodes.clear()
        img = bpy.data.images.load(os.path.join(QUADRI, clip[k])); img.source = 'MOVIE'
        tx = tnt.nodes.new('ShaderNodeTexImage'); tx.image = img
        tx.image_user.frame_duration = img.frame_duration; tx.image_user.frame_start = 1
        tx.image_user.frame_offset = rnd.randint(0, max(0, img.frame_duration - 1))
        tx.image_user.use_cyclic = True; tx.image_user.use_auto_refresh = True
        em = tnt.nodes.new('ShaderNodeEmission'); ou = tnt.nodes.new('ShaderNodeOutputMaterial')
        tnt.links.new(tx.outputs['Color'], em.inputs['Color']); tnt.links.new(em.outputs[0], ou.inputs[0])
        acceso = ACCENSIONE + i * 9
        anima(em.inputs['Strength'], 'default_value', [(1, 0.0), (acceso, 0.0), (acceso + 2, 5.0), (acceso + 3, 1.2), (acceso + 5, 4.0)])
        y0, y1, z0, z1 = yc - CW / 2, yc + CW / 2, CZ - CH / 2, CZ + CH / 2
        if lato < 0:
            v = [(x, y1, z0), (x, y0, z0), (x, y0, z1), (x, y1, z1)]
        else:
            v = [(x, y0, z0), (x, y1, z0), (x, y1, z1), (x, y0, z1)]
        tela = mesh(nome, v, [(0, 1, 2, 3)], mt, uv=[(1, 0), (0, 0), (0, 1), (1, 1)])   # u invertita: le clip si leggono dritte
        if lato > 0 and i == N_QUADRI - 3: ultimo = (x, yc, CZ)
        # cornice d'oro sottile e arrotondata (smusso)
        xf0, xf1 = sorted((x, x - lato * 0.06))
        t = 0.055
        unisci(f'cornice {lato:+d} {i}', [scatola(xf0, xf1, y0 - t, y1 + t, z0 - t, z0), scatola(xf0, xf1, y0 - t, y1 + t, z1, z1 + t),
                                          scatola(xf0, xf1, y0 - t, y0, z0, z1), scatola(xf0, xf1, y1, y1 + t, z0, z1)], oro, smusso=0.018)
        # faretto sul binario puntato sul quadro: lampada visibile + luce spot
        fx = lato * 1.32
        faretti_vis.append(scatola(fx - 0.05, fx + 0.05, yc - 0.05, yc + 0.05, ALT - 0.26, ALT - 0.06))
        b2 = bpy.data.objects.new(f'bulbo {lato:+d} {i}', bpy.data.meshes.new('b'))
        vb, fb2 = scatola(fx - 0.035, fx + 0.035, yc - 0.035, yc + 0.035, ALT - 0.275, ALT - 0.26)
        b2.data.from_pydata(vb, [], fb2); b2.data.materials.append(bulbo_m); sc.collection.objects.link(b2)
        L = bpy.data.lights.new(f'spot {lato:+d} {i}', 'SPOT'); L.spot_size = math.radians(38); L.spot_blend = 0.55; L.shadow_soft_size = 0.05
        L.color = (1.0, 0.86, 0.7)
        anima(L, 'energy', [(1, 0.0), (acceso, 0.0), (acceso + 2, 900.0), (acceso + 3, 200.0), (acceso + 5, 750.0)])
        so = bpy.data.objects.new(f'spot {lato:+d} {i}', L); sc.collection.objects.link(so)
        so.location = (fx, yc, ALT - 0.28)
        d = (x - fx, 0, CZ - (ALT - 0.28)); so.rotation_euler = (0, -math.copysign(math.atan2(abs(d[0]), -d[2]), d[0]), 0)
unisci('binari', binari, lampada_m)
unisci('faretti', faretti_vis, lampada_m, smusso=0.01)

# ---------------------------------------------------------------- testi 3D nel corridoio
fnt = bpy.data.fonts.load(FONT)
cromo_scuro, _ = principled('cromo scuro', (0.55, 0.55, 0.6), 0.18, 1.0)
cromo, _ = principled('avorio lucido', (0.85, 0.78, 0.66), 0.28, 0.35, **{'Coat Weight': 0.6})   # sotto il faretto si legge (il cromo puro rifletterebbe il buio)
def testo(righe, y, mat, dimensione=0.24):
    cu = bpy.data.curves.new('testo', 'FONT'); cu.body = righe; cu.font = fnt; cu.size = dimensione
    cu.extrude = 0.035; cu.bevel_depth = 0.006; cu.bevel_resolution = 3; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.space_line = 0.95
    ob = bpy.data.objects.new('testo ' + righe.split('\n')[0], cu); sc.collection.objects.link(ob)
    ob.location = (0, y, 1.62); ob.rotation_euler = (math.radians(90), 0, math.radians(180))   # rivolto verso la camera (+y)
    ob.data.materials.append(mat)
    return ob
t1 = testo("ALL'INIZIO,\nIL BUIO.", -2.2, cromo)
t2 = testo('POI, UNA\nSCINTILLA.', -12.6, cromo)
L2 = bpy.data.lights.new('luce testo 2', 'SPOT'); L2.spot_size = math.radians(24); L2.spot_blend = 0.6; L2.color = (1.0, 0.85, 0.65)
lo2 = bpy.data.objects.new('luce testo 2', L2); sc.collection.objects.link(lo2); lo2.location = (0.0, -9.6, ALT - 0.1)
lo2.rotation_euler = (math.radians(-55), 0, 0)
anima(L2, 'energy', [(1, 0.0), (ACCENSIONE + 30, 0.0), (ACCENSIONE + 34, 700.0)])
# luce morbida che «tocca» appena il primo testo nel buio
L = bpy.data.lights.new('luce testo', 'SPOT'); L.energy = 450; L.spot_size = math.radians(22); L.spot_blend = 0.6; L.color = (0.85, 0.9, 1.0)
lo = bpy.data.objects.new('luce testo', L); sc.collection.objects.link(lo); lo.location = (0.0, 0.8, ALT - 0.1)
lo.rotation_euler = (math.radians(-55), 0, 0)   # dall'alto, davanti al testo: lo tocca senza illuminare pareti e tappeto
anima(L, 'energy', [(1, 450.0), (ACCENSIONE + 20, 450.0), (ACCENSIONE + 40, 0.0)])

# ---------------------------------------------------------------- camera: avanza, attraversa i testi, entra nell'ultimo quadro
cam = bpy.data.objects.new('camera', bpy.data.cameras.new('camera')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.lens = 18; cam.data.clip_start = 0.02
cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = 4.0
mira = bpy.data.objects.new('mira', None); sc.collection.objects.link(mira)
cam.data.dof.focus_object = mira
c = cam.constraints.new('TRACK_TO'); c.target = mira; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
qx, qy, qz = ultimo
percorso = [  # (fotogramma, posizione camera, punto guardato)
    (1, (0, 3.0, 1.62), (0, -6, 1.62)),
    (93, (0, -0.6, 1.62), (0, -9, 1.62)),
    (125, (0.0, -3.6, 1.6), (0, -12, 1.6)),        # ha attraversato «ALL'INIZIO, IL BUIO.»
    (234, (0.05, -10.2, 1.62), (0, -19, 1.62)),
    (262, (-0.05, -14.2, 1.58), (0, -23, 1.58)),   # ha attraversato «POI, UNA SCINTILLA.»
    (318, (0.15, qy + 5.0, 1.6), (0.8, qy - 2.0, 1.66)),
    (346, (0.35, qy + 1.2, qz), (qx, qy, qz)),     # gira verso il quadro
    (372, (qx - 1.0, qy, qz), (qx, qy, qz)),       # dentro il quadro: la tela riempie l'inquadratura
]
for f, p, m in percorso:
    cam.location = p; cam.keyframe_insert('location', frame=f)
    mira.location = m; mira.keyframe_insert('location', frame=f)
for ob in (cam, mira):
    for fc in ob.animation_data.action.fcurves:
        for k in fc.keyframe_points: k.interpolation = 'BEZIER'; k.handle_left_type = k.handle_right_type = 'AUTO_CLAMPED'
# rollio leggero durante il carrello
cam.data.keyframe_insert('lens', frame=1)

if solo:
    for f in solo:
        sc.frame_set(f); sc.render.filepath = os.path.join(uscita, f'still-{f:04d}'); bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)
print('fatto:', uscita)
