# Prova Blender (Cycles): il logo di Claude Code (theSVG, MIT) estruso con smusso, materiale arancio satinato,
# studio a softbox (luci ad area su fondo scuro), camera che gira lenta attorno. 3 s a 30 fps, 1080x1920, PNG.
# Uso (senza interfaccia):
#   strumenti\blender\blender-4.4.3-windows-x64\blender.exe -b -P strumenti\blender\prova-logo-cycles.py -- <cartella_uscita>
import bpy, sys, math, os

arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
uscita = arg[0] if arg else os.path.join(os.path.dirname(__file__), 'prova')
solo = [int(x) for x in arg[1].split(',')] if len(arg) > 1 else None   # fotogrammi singoli per le prove di look
SVG = os.path.join(os.path.dirname(__file__), '..', '..', 'produzione', 'risorse', 'svg', 'thesvg', 'marchi', 'claude-code-color.svg')

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.samples = 96
sc.cycles.use_denoising = True
# GPU se disponibile (OptiX, poi CUDA, poi HIP); altrimenti CPU
prefs = bpy.context.preferences.addons['cycles'].preferences
for tipo in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
    try:
        prefs.compute_device_type = tipo
        prefs.get_devices()
        if any(d.type == tipo for d in prefs.devices):
            for d in prefs.devices: d.use = True
            sc.cycles.device = 'GPU'
            print('Cycles su GPU:', tipo)
            break
    except Exception:
        pass
sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
sc.render.fps = 30
sc.frame_start, sc.frame_end = 1, 90
sc.render.image_settings.file_format = 'PNG'
sc.render.filepath = os.path.join(uscita, 'f')
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Medium High Contrast'

# mondo: quasi nero, un filo di luce ambiente
w = bpy.data.worlds.new('mondo'); sc.world = w; w.use_nodes = True
nt = w.node_tree
nt.nodes.clear()
bg = nt.nodes.new('ShaderNodeBackground')
out = nt.nodes.new('ShaderNodeOutputWorld')
nt.links.new(bg.outputs[0], out.inputs[0])
bg.inputs[0].default_value = (0.0015, 0.0013, 0.0013, 1)
out.is_active_output = True
w.color = (0.0015, 0.0013, 0.0013)   # il colore base del mondo vale anche quando i nodi non sono letti

def principled(nome):
    m = bpy.data.materials.new(nome); m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()   # i nodi predefiniti hanno nomi tradotti (Blender in italiano: «Generico BSDF»): si ricreano
    b = nt.nodes.new('ShaderNodeBsdfPrincipled')
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(b.outputs[0], o.inputs[0])
    return m, b

# logo: importa l'SVG (curve), unisci, estrudi con smusso, centra
bpy.ops.import_curve.svg(filepath=SVG)
curve = [o for o in bpy.context.scene.objects if o.type == 'CURVE']
for o in curve: o.select_set(True)
bpy.context.view_layer.objects.active = curve[0]
if len(curve) > 1: bpy.ops.object.join()
logo = bpy.context.view_layer.objects.active
logo.data.extrude = 0.0007
logo.data.bevel_depth = 0.00012
logo.data.offset = -0.00006   # lo smusso cresce verso l'esterno: l'offset negativo tiene il profilo (e gli occhi) dell'SVG
logo.data.bevel_resolution = 6
bpy.ops.object.origin_set(type='ORIGIN_GEOMETRY', center='BOUNDS')
logo.location = (0, 0, 0)
d = max(logo.dimensions.x, logo.dimensions.y)
logo.scale = [2.0 / d] * 3
logo.rotation_euler = (math.radians(90), 0, 0)

m, b = principled('arancio')
b.inputs['Base Color'].default_value = (0.70, 0.20, 0.11, 1)     # D97757 in lineare
b.inputs['Roughness'].default_value = 0.32
b.inputs['Coat Weight'].default_value = 0.6
b.inputs['Coat Roughness'].default_value = 0.08
logo.data.materials.clear()   # via il materiale creato dall'import SVG
logo.data.materials.append(m)

# pavimento scuro lucido che riceve ombre e riflessi
me = bpy.data.meshes.new('pavimento')   # mesh costruita dai dati: gli operatori bpy.ops.mesh in -b non creano nulla qui
me.from_pydata([(-20, -20, -0.95), (20, -20, -0.95), (20, 20, -0.95), (-20, 20, -0.95)], [], [(0, 1, 2, 3)])
pav = bpy.data.objects.new('pavimento', me); sc.collection.objects.link(pav)
mp, bp = principled('pavimento')
bp.inputs['Base Color'].default_value = (0.004, 0.0038, 0.004, 1)
bp.inputs['Roughness'].default_value = 0.55
bp.inputs['Specular IOR Level'].default_value = 0.25
pav.data.materials.append(mp)

# studio: softbox grande dall'alto, striscia laterale, controluce calda
def luce(nome, pos, rot, forza, dim, colore=(1, 1, 1)):
    l = bpy.data.lights.new(nome, 'AREA'); l.energy = forza; l.size = dim[0]; l.shape = 'RECTANGLE'; l.size_y = dim[1]; l.color = colore
    o = bpy.data.objects.new(nome, l); o.location = pos; o.rotation_euler = [math.radians(a) for a in rot]
    sc.collection.objects.link(o)
luce('chiave', (-2.5, -3.0, 3.2), (50, 0, -35), 420, (2.5, 1.2))
luce('striscia', (3.2, -1.5, 0.8), (90, 0, 65), 90, (0.25, 3.0), (0.85, 0.9, 1.0))
luce('controluce', (0, 3.5, 2.0), (-60, 0, 180), 520, (4.0, 0.6), (1.0, 0.82, 0.65))

# camera: gira lenta attorno al logo (da -35° a +20°), puntata al centro
cam = bpy.data.objects.new('camera', bpy.data.cameras.new('camera')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.lens = 50
cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = 2.8
bersaglio = bpy.data.objects.new('bersaglio', None); sc.collection.objects.link(bersaglio)
cam.data.dof.focus_object = bersaglio
t = cam.constraints.new('TRACK_TO'); t.target = bersaglio; t.track_axis = 'TRACK_NEGATIVE_Z'; t.up_axis = 'UP_Y'
for f, ang in ((1, -35), (90, 20)):
    a = math.radians(ang); r = 9.0
    cam.location = (r * math.sin(a), -r * math.cos(a), 1.2)
    cam.keyframe_insert('location', frame=f)
for fc in cam.animation_data.action.fcurves:
    for k in fc.keyframe_points: k.interpolation = 'SINE'; k.easing = 'EASE_IN_OUT'

if solo:
    for f in solo:
        sc.frame_set(f); sc.render.filepath = os.path.join(uscita, f'still-{f:04d}'); bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)
print('fatto:', uscita)
