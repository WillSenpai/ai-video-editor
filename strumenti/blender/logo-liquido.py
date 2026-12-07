# Inquadratura Blender (Cycles): il logo di Claude Code (theSVG, MIT) emerge da un liquido arancione viscoso.
# - liquido: griglia fitta con increspature ad anelli che partono quando il logo rompe la superficie (modificatore
#   Wave) più un movimento lento continuo (Displace con rumore che scorre); materiale arancione lucido con subsurface
# - logo: sale dal liquido con curva morbida, bagnato (vernice lucida), poi ondeggia appena
# - camera: un giro completo attorno al logo, lenta all'inizio, veloce a metà, di nuovo lenta fino al punto di
#   partenza (curva Bezier con maniglie lunghe sulla rotazione di un perno)
# Uso: blender.exe -b -P strumenti/blender/logo-liquido.py -- <cartella_uscita> [fotogrammi,separati,da,virgola]
import bpy, sys, math, os

arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
uscita = arg[0] if arg else os.path.join(os.path.dirname(__file__), 'liquido')
solo = [int(x) for x in arg[1].split(',')] if len(arg) > 1 else None
QUI = os.path.dirname(os.path.abspath(__file__))
SVG = os.path.join(QUI, '..', '..', 'produzione', 'risorse', 'svg', 'thesvg', 'marchi', 'claude-code-color.svg')
FINE = 234                      # 7,8 s a 30 fps: tutta la firma del trailer
ORBITA = 150                    # il giro completo della camera (lento-veloce-lento) dura i primi 150 fotogrammi
OCCHIOLINO = 178                # l occhio destro si chiude e si riapre da qui
EMERGE = (10, 70)               # il logo sale tra questi fotogrammi
ROTTURA = 38                    # fotogramma in cui il logo rompe la superficie: partono gli anelli

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.samples = 128
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 8
prefs = bpy.context.preferences.addons['cycles'].preferences
for tipo in ('OPTIX', 'CUDA', 'HIP'):
    try:
        prefs.compute_device_type = tipo; prefs.get_devices()
        if any(d.type == tipo for d in prefs.devices):
            for d in prefs.devices: d.use = True
            sc.cycles.device = 'GPU'; print('Cycles su GPU:', tipo); break
    except Exception: pass
sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
sc.render.fps = 30
sc.frame_start, sc.frame_end = 1, FINE
sc.render.image_settings.file_format = 'PNG'
sc.render.filepath = os.path.join(uscita, 'f')
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Medium High Contrast'
# Profili di render (variabile d'ambiente BL_PROFILO):
#   pieno  (default) Cycles 128 campioni, 8 rimbalzi, denoise predefinito
#   veloce  Cycles con campionamento adattivo (soglia 0,03, max 48), denoiser OptiX sulla GPU, 4 rimbalzi, niente caustiche
#   eevee   Eevee (Blender 4.2+) con ray tracing: quasi tempo reale, qualità vicina a Cycles per scene come questa
PROFILO = os.environ.get('BL_PROFILO', 'veloce')   # misurato 28/11: veloce 2,4 s a fotogramma contro 10,6 del pieno, immagine praticamente uguale
if PROFILO == 'veloce':
    sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = 0.03; sc.cycles.samples = 48
    sc.cycles.denoiser = 'OPTIX'; sc.cycles.denoising_use_gpu = True
    sc.cycles.max_bounces = 4; sc.cycles.glossy_bounces = 3; sc.cycles.transmission_bounces = 3; sc.cycles.diffuse_bounces = 2
    sc.cycles.caustics_reflective = sc.cycles.caustics_refractive = False
    sc.render.use_persistent_data = True
elif PROFILO == 'eevee':
    sc.render.engine = 'BLENDER_EEVEE_NEXT'
    sc.eevee.taa_render_samples = 32
    sc.eevee.use_raytracing = True
    sc.eevee.ray_tracing_options.resolution_scale = '1'
    sc.eevee.use_shadows = True
print('Profilo di render:', PROFILO, sc.render.engine)

def principled(nome):
    m = bpy.data.materials.new(nome); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()   # Blender in italiano: i nodi predefiniti hanno nomi tradotti
    b = nt.nodes.new('ShaderNodeBsdfPrincipled'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(b.outputs[0], o.inputs[0])
    return m, b

# mondo quasi nero
w = bpy.data.worlds.new('mondo'); sc.world = w; w.use_nodes = True; w.color = (0.001, 0.001, 0.001)
nt = w.node_tree; nt.nodes.clear()
bg = nt.nodes.new('ShaderNodeBackground'); out = nt.nodes.new('ShaderNodeOutputWorld'); out.is_active_output = True
nt.links.new(bg.outputs[0], out.inputs[0]); bg.inputs[0].default_value = (0.001, 0.001, 0.0012, 1)

# ---------------------------------------------------------------- liquido
N, L = 360, 24.0
vert = [((i / N - 0.5) * L, (j / N - 0.5) * L, 0.0) for j in range(N + 1) for i in range(N + 1)]
facce = [(j * (N + 1) + i, j * (N + 1) + i + 1, (j + 1) * (N + 1) + i + 1, (j + 1) * (N + 1) + i) for j in range(N) for i in range(N)]
me = bpy.data.meshes.new('liquido'); me.from_pydata(vert, [], facce)
for p in me.polygons: p.use_smooth = True
liquido = bpy.data.objects.new('liquido', me); sc.collection.objects.link(liquido)
# anelli: partono quando il logo rompe la superficie, si allargano e si smorzano
onda = liquido.modifiers.new('anelli', 'WAVE')
onda.use_normal = False; onda.use_x = onda.use_y = True; onda.use_cyclic = False
onda.time_offset = ROTTURA; onda.height = 0.16; onda.width = 1.1; onda.narrowness = 1.0; onda.speed = 0.05
onda.falloff_radius = 9.0; onda.damping_time = 90; onda.lifetime = 0
# movimento lento continuo: rumore che scorre sotto la superficie
tex = bpy.data.textures.new('rumore', 'CLOUDS'); tex.noise_scale = 2.6; tex.noise_depth = 2
vuoto = bpy.data.objects.new('scorrimento', None); sc.collection.objects.link(vuoto)
dis = liquido.modifiers.new('moto', 'DISPLACE'); dis.texture = tex; dis.texture_coords = 'OBJECT'; dis.texture_coords_object = vuoto; dis.strength = 0.05
vuoto.location = (0, 0, 0); vuoto.keyframe_insert('location', frame=1)
vuoto.location = (1.2, 0.6, 0.3); vuoto.keyframe_insert('location', frame=FINE)
for fc in vuoto.animation_data.action.fcurves:
    for k in fc.keyframe_points: k.interpolation = 'LINEAR'
ml, bl = principled('liquido arancione')
bl.inputs['Base Color'].default_value = (0.36, 0.07, 0.02, 1)
bl.inputs['Roughness'].default_value = 0.035
bl.inputs['Subsurface Weight'].default_value = 0.0 if PROFILO == 'veloce' else 0.12
bl.inputs['Subsurface Radius'].default_value = (0.9, 0.35, 0.15)
bl.inputs['Coat Weight'].default_value = 0.4
liquido.data.materials.append(ml)

# ---------------------------------------------------------------- logo
bpy.ops.import_curve.svg(filepath=SVG)
curve = [o for o in sc.objects if o.type == 'CURVE']
for o in curve: o.select_set(True)
bpy.context.view_layer.objects.active = curve[0]
if len(curve) > 1: bpy.ops.object.join()
logo = bpy.context.view_layer.objects.active
logo.data.extrude = 0.0007; logo.data.bevel_depth = 0.00012; logo.data.offset = -0.00006; logo.data.bevel_resolution = 6
bpy.ops.object.origin_set(type='ORIGIN_GEOMETRY', center='BOUNDS')
d = max(logo.dimensions.x, logo.dimensions.y)
logo.scale = [2.2 / d] * 3
logo.rotation_euler = (math.radians(90), 0, 0)
mg, bg2 = principled('logo bagnato')
bg2.inputs['Base Color'].default_value = (0.92, 0.30, 0.13, 1)
bg2.inputs['Roughness'].default_value = 0.28
bg2.inputs['Coat Weight'].default_value = 1.0
bg2.inputs['Coat Roughness'].default_value = 0.03
logo.data.materials.clear(); logo.data.materials.append(mg)
# sale dal liquido (curva morbida), poi ondeggia appena
for f, z in ((1, -2.2), (EMERGE[0], -2.2), (EMERGE[1], 0.5)):   # fine: le gambe restano immerse
    logo.location = (0, 0, z); logo.keyframe_insert('location', index=2, frame=f)
fc = logo.animation_data.action.fcurves[0]
for k in fc.keyframe_points: k.interpolation = 'BEZIER'; k.handle_left_type = k.handle_right_type = 'AUTO_CLAMPED'
oscilla = fc.modifiers.new('NOISE'); oscilla.scale = 40; oscilla.strength = 0.06; oscilla.frame_start = EMERGE[1]; oscilla.use_restricted_range = True
oscilla.frame_end = FINE; oscilla.blend_in = 20

# occhiolino con una SHAPE KEY (corso 3DXMentor, lezioni 88-89): il logo-curva diventa una mesh, poi la chiave
# «occhiolino» abbassa i vertici del bordo dell'occhio destro (buco x 16,51-18, y 8,10-10,95 nell'SVG 24×24 disegnato
# da y 5 a y 20) fino a lasciare una fessura: l'occhio si chiude davvero, senza pezzi aggiunti. La testa si inclina.
bb = logo.bound_box   # spazio locale della curva: x 0..24 dell'SVG, y 5..20 capovolta
lx0, lx1 = min(v[0] for v in bb), max(v[0] for v in bb)
ly0, ly1 = min(v[1] for v in bb), max(v[1] for v in bb)
sx = lambda x: lx0 + x / 24 * (lx1 - lx0)
sy = lambda y: ly1 - (y - 5) / 15 * (ly1 - ly0)
ex0, ex1, ey_alto, ey_basso = sx(16.51), sx(18.0), sy(8.102), sy(10.949)
dg = bpy.context.evaluated_depsgraph_get()
me_logo = bpy.data.meshes.new_from_object(logo.evaluated_get(dg))   # curva → mesh (con estrusione e smusso)
curva = logo
logo = bpy.data.objects.new('logo', me_logo); sc.collection.objects.link(logo)
logo.location, logo.rotation_euler, logo.scale = curva.location.copy(), curva.rotation_euler.copy(), curva.scale.copy()
logo.animation_data_create(); logo.animation_data.action = curva.animation_data.action   # salita dal liquido e oscillazione
if hasattr(logo.animation_data, 'action_slot'): logo.animation_data.action_slot = curva.animation_data.action_slot   # Blender 4.4: senza lo slot l'azione non anima
bpy.data.objects.remove(curva)
for pl in me_logo.polygons: pl.use_smooth = False
logo.shape_key_add(name='Basis', from_mix=False)
occhio = logo.shape_key_add(name='occhiolino', from_mix=False)
m = 0.00026   # margine: comprende l'anello dello smusso attorno al buco
spostati = 0
for v in occhio.data:
    x, y, z = v.co
    if ex0 - m <= x <= ex1 + m and ey_basso - m <= y <= ey_alto + m and y > ey_basso:
        v.co.y = ey_basso + (y - ey_basso) * 0.15   # resta una fessura alta il 15% dell'occhio
        spostati += 1
print('occhiolino: vertici spostati', spostati)
O = OCCHIOLINO
for f, val in ((1, 0.0), (O, 0.0), (O + 5, 1.0), (O + 13, 1.0), (O + 19, 0.0)):   # chiude in 5 fotogrammi, tiene, riapre
    occhio.value = val; occhio.keyframe_insert('value', frame=f)
for f, r in ((O - 4, 0), (O + 6, 7), (O + 16, 7), (O + 26, 0)):          # piccola inclinazione della testa
    logo.rotation_euler.y = math.radians(r); logo.keyframe_insert('rotation_euler', index=1, frame=f)
for ad in (me_logo.shape_keys.animation_data, logo.animation_data):
    for fc2 in ad.action.fcurves:
        if fc2.data_path in ('rotation_euler',) or 'value' in fc2.data_path:
            for k in fc2.keyframe_points: k.interpolation = 'BEZIER'; k.handle_left_type = k.handle_right_type = 'AUTO_CLAMPED'

# ---------------------------------------------------------------- luci (riflessi lunghi sul liquido)
def luce(nome, pos, rot, forza, dim, colore=(1, 1, 1)):
    l = bpy.data.lights.new(nome, 'AREA'); l.energy = forza; l.shape = 'RECTANGLE'; l.size, l.size_y = dim; l.color = colore
    o = bpy.data.objects.new(nome, l); o.location = pos; o.rotation_euler = [math.radians(a) for a in rot]; sc.collection.objects.link(o)
luce('softbox', (0, 0, 7), (0, 0, 0), 650, (6, 2.5))
luce('striscia sinistra', (-6, 2, 3), (60, 0, -110), 500, (0.4, 6), (0.9, 0.93, 1.0))
luce('controluce', (0, 7, 2.5), (-70, 0, 180), 700, (7, 0.8), (1.0, 0.8, 0.6))
luce('striscia destra', (6, -1, 2.5), (60, 0, 70), 300, (0.4, 5), (1.0, 0.9, 0.8))

# ---------------------------------------------------------------- camera: giro completo, lento-veloce-lento
perno = bpy.data.objects.new('perno', None); sc.collection.objects.link(perno)
perno.location = (0, 0, 0.6)
cam = bpy.data.objects.new('camera', bpy.data.cameras.new('camera')); sc.collection.objects.link(cam); sc.camera = cam
cam.parent = perno; cam.location = (0, -8.5, 1.4)
cam.data.lens = 45
cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = 2.2; cam.data.dof.focus_object = perno
mira = cam.constraints.new('TRACK_TO'); mira.target = perno; mira.track_axis = 'TRACK_NEGATIVE_Z'; mira.up_axis = 'UP_Y'
perno.rotation_euler = (0, 0, 0); perno.keyframe_insert('rotation_euler', index=2, frame=1)
perno.rotation_euler = (0, 0, math.radians(360)); perno.keyframe_insert('rotation_euler', index=2, frame=ORBITA)
fc = perno.animation_data.action.fcurves[0]
for k in fc.keyframe_points:
    k.interpolation = 'BEZIER'; k.handle_left_type = k.handle_right_type = 'FREE'
# maniglie lunghe e piatte: parte e arriva quasi ferma, a metà gira veloce (circa 3,5 volte la velocità media)
a, b = fc.keyframe_points
lung = (ORBITA - 1) * 0.47
a.handle_right = (a.co.x + lung, a.co.y); b.handle_left = (b.co.x - lung, b.co.y)
# la camera si abbassa un po' a metà giro e torna su: più dinamica
for f, z in ((1, 1.4), (ORBITA // 2, 0.7), (ORBITA, 1.4)):
    cam.location.z = z; cam.keyframe_insert('location', index=2, frame=f)
for k in cam.animation_data.action.fcurves[0].keyframe_points: k.interpolation = 'BEZIER'; k.handle_left_type = k.handle_right_type = 'AUTO_CLAMPED'

if solo:
    for f in solo:
        sc.frame_set(f); sc.render.filepath = os.path.join(uscita, f'still-{f:04d}'); bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)
print('fatto:', uscita)
