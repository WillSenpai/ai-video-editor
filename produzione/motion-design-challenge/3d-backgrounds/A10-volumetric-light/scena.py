# A10 · Volumetric Light Dimension (Blender Cycles, profilo «volume»)
# Griglia prospettica emissiva con onda di luce radiale, cinque fasci in un volume limitato che si accendono in sequenza,
# si incrociano al centro (hero) e si riaprono; pulviscolo sospeso; glare del compositor (bagliore + stelle).
import bpy, os, sys, math, random
QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(QUI, '..', '..', 'lib'))
import bl_comune as K
from mathutils import Vector

cfg = K.configurazione(QUI)
C = cfg['concept']; D = C['durata_s']
uscita, fotogrammi = K.argomenti(); uscita = uscita or os.path.join(QUI, 'frames')
sc = K.scena(cfg, D, profilo=os.environ.get('BL_PROFILO', 'volume'), campioni=48)   # 48 campioni + denoise OptiX (420 fotogrammi a 60 fps)
sc.cycles.volume_step_rate = 1.5; sc.cycles.volume_max_steps = 256
sc.cycles.sample_clamp_indirect = 6.0
rnd = random.Random(9)

def lin_rgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)
PAL = {k: lin_rgb(v) for k, v in C['palette'].items()}

w = bpy.data.worlds.new('mondo'); sc.world = w; nt = K.nodi(w)
bg = nt.nodes.new('ShaderNodeBackground'); o = nt.nodes.new('ShaderNodeOutputWorld')
bg.inputs[0].default_value = (0.0006, 0.0005, 0.0012, 1); nt.links.new(bg.outputs[0], o.inputs[0])

# ---- pavimento: griglia emissiva + onda radiale (il tempo entra da un nodo Valore aggiornato a ogni fotogramma)
gm = bpy.data.materials.new('griglia'); g = K.nodi(gm)
tc = g.nodes.new('ShaderNodeTexCoord'); sep = g.nodes.new('ShaderNodeSeparateXYZ')
g.links.new(tc.outputs['Object'], sep.inputs[0])
def op(tipo, a=None, b=None, val=None):
    n = g.nodes.new('ShaderNodeMath'); n.operation = tipo
    if a is not None: g.links.new(a, n.inputs[0]) if not isinstance(a, (int, float)) else setattr(n.inputs[0], 'default_value', a)
    if b is not None: g.links.new(b, n.inputs[1]) if not isinstance(b, (int, float)) else setattr(n.inputs[1], 'default_value', b)
    return n.outputs[0]
def linea(coord, passo=0.6, spess=0.018):
    f = op('FRACT', op('DIVIDE', coord, passo))
    d = op('ABSOLUTE', op('SUBTRACT', f, 0.5))           # 0,5 sulla linea
    return op('GREATER_THAN', d, 0.5 - spess)          # 1 sulla linea, 0 altrove
lx = linea(sep.outputs['X']); ly = linea(sep.outputs['Y'])
lin = op('MAXIMUM', lx, ly)
# onda: picco gaussiano su distanza - velocità * t
dist = op('SQRT', op('ADD', op('MULTIPLY', sep.outputs['X'], sep.outputs['X']), op('MULTIPLY', sep.outputs['Y'], sep.outputs['Y'])))
tempo = g.nodes.new('ShaderNodeValue'); TEMPO = tempo.outputs[0]
fronte = op('SUBTRACT', dist, op('MULTIPLY', TEMPO, 9.0))
onda = op('EXPONENT', op('MULTIPLY', op('MULTIPLY', fronte, fronte), -0.35))
base = g.nodes.new('ShaderNodeValue'); BASE = base.outputs[0]
forza = op('MULTIPLY', lin, op('ADD', BASE, op('MULTIPLY', onda, 4.0)))
sfuma = op('EXPONENT', op('MULTIPLY', dist, -0.12))     # la griglia si spegne in lontananza
forza = op('MULTIPLY', forza, sfuma)
mixc = g.nodes.new('ShaderNodeMix'); mixc.data_type = 'RGBA'
mixc.inputs[6].default_value = (*PAL['viola'], 1); mixc.inputs[7].default_value = (*PAL['ciano'], 1)
g.links.new(onda, mixc.inputs['Factor'])
em = g.nodes.new('ShaderNodeEmission'); g.links.new(mixc.outputs[2], em.inputs['Color']); g.links.new(forza, em.inputs['Strength'])
dif = g.nodes.new('ShaderNodeBsdfPrincipled'); dif.inputs['Base Color'].default_value = (0.01, 0.01, 0.015, 1); dif.inputs['Roughness'].default_value = 0.25
add = g.nodes.new('ShaderNodeAddShader'); g.links.new(dif.outputs[0], add.inputs[0]); g.links.new(em.outputs[0], add.inputs[1])
go = g.nodes.new('ShaderNodeOutputMaterial'); g.links.new(add.outputs[0], go.inputs[0])
K.piano('griglia', 120, 120, gm)

# ---- volume limitato con densità che respira (rumore)
vm = bpy.data.materials.new('nebbia'); v = K.nodi(vm)
pv = v.nodes.new('ShaderNodeVolumePrincipled'); vo = v.nodes.new('ShaderNodeOutputMaterial')
nz = v.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.18; nz.inputs['Detail'].default_value = 2
rm = v.nodes.new('ShaderNodeMapRange'); rm.inputs['To Min'].default_value = 0.012; rm.inputs['To Max'].default_value = 0.05
v.links.new(nz.outputs['Fac'], rm.inputs['Value']); v.links.new(rm.outputs['Result'], pv.inputs['Density'])
pv.inputs['Anisotropy'].default_value = 0.45
v.links.new(pv.outputs[0], vo.inputs['Volume'])
cv = [(-30, -30, 0.01), (30, -30, 0.01), (30, 30, 0.01), (-30, 30, 0.01), (-30, -30, 9), (30, -30, 9), (30, 30, 9), (-30, 30, 9)]
cf = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
neb = K.mesh('nebbia', cv, cf, vm); neb.visible_shadow = False

# ---- fasci
COL = [PAL['ciano'], PAL['arancio'], PAL['magenta'], PAL['viola'], PAL['ciano']]
SORG = [(-7, 6, 8.5), (-3.5, 11, 8.5), (0, 8, 8.8), (3.5, 11, 8.5), (7, 6, 8.5)]
FASCI = []
for i, (c, s) in enumerate(zip(COL, SORG)):
    ld = bpy.data.lights.new('fascio%d' % i, 'SPOT'); ld.color = c; ld.spot_size = math.radians(9); ld.spot_blend = 0.35; ld.shadow_soft_size = 0.05
    ob = bpy.data.objects.new('fascio%d' % i, ld); sc.collection.objects.link(ob); FASCI.append((ob, ld, Vector(s)))

# ---- pulviscolo
pm, _ = K.emissivo('pulviscolo', (1.0, 0.85, 0.7), 1.6)
POLV = []
for i in range(220):
    sp = K.uv_sfera('p%d' % i, rnd.uniform(0.006, 0.016), 8, 4, pm)
    POLV.append((sp, Vector((rnd.uniform(-9, 9), rnd.uniform(-4, 16), rnd.uniform(0.2, 6))), rnd.uniform(0, 6.28)))

# ---- compositor: bagliore e stelle sui punti caldi
sc.use_nodes = True
ct = sc.node_tree; ct.nodes.clear()
rl = ct.nodes.new('CompositorNodeRLayers'); g1 = ct.nodes.new('CompositorNodeGlare'); g2 = ct.nodes.new('CompositorNodeGlare'); co = ct.nodes.new('CompositorNodeComposite')
g1.glare_type = 'FOG_GLOW'; g1.threshold = 1.2; g1.size = 8; g1.mix = -0.6
g2.glare_type = 'STREAKS'; g2.threshold = 12.0; g2.streaks = 4; g2.angle_offset = math.radians(20); g2.fade = 0.88; g2.mix = -0.8
ct.links.new(rl.outputs['Image'], g1.inputs['Image']); ct.links.new(g1.outputs['Image'], g2.inputs['Image']); ct.links.new(g2.outputs['Image'], co.inputs['Image'])

cam = K.camera('camera', 28)
cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = 3.5
fuoco = bpy.data.objects.new('fuoco', None); sc.collection.objects.link(fuoco); cam.data.dof.focus_object = fuoco

def prepara(t):
    TEMPO.default_value = max(0.0, t - 2.0)                         # l'onda parte quando la griglia è accesa
    if t > 4.4: TEMPO.default_value = (t - 4.4) * 1.3                 # seconda onda dall'incrocio dei fasci (hero)
    BASE.default_value = 0.45 * K.smooth(K.fase(t, 0.2, 1.6))
    cx = 0.0
    for i, (ob, ld, s) in enumerate(FASCI):
        acc = K.expo_out(K.fase(t, 0.6 + i * 0.32, 1.2 + i * 0.32))  # accensioni in sequenza
        ld.energy = 34000 * acc * (1 + 0.6 * math.exp(-((t - 4.4) / 0.25) ** 2))
        spazza = Vector((s.x * 0.6 + 2.5 * math.sin(t * 0.9 + i * 1.3), s.y - 3 + 2 * math.cos(t * 0.7 + i), 0))
        incrocio = Vector((0, 7.5, 0))
        ki = K.cubic_io(K.fase(t, 3.5, 4.4)) * (1 - K.cubic_io(K.fase(t, 4.9, 6.2)))
        bers = spazza.lerp(incrocio, ki)
        ob.location = s; ob.rotation_mode = 'QUATERNION'; ob.rotation_quaternion = (bers - s).to_track_quat('-Z', 'Y')
    for sp, base, f0 in POLV:
        sp.location = base + Vector((0.3 * math.sin(t * 0.4 + f0), 0, 0.25 * math.sin(t * 0.3 + f0 * 2) + t * 0.05))
    # camera: volo basso in avanti tra le colonne, poi sale e guarda in alto l'incrocio, infine si stabilizza
    kd = K.sine_io(K.fase(t, 0, D))
    kh = K.cubic_io(K.fase(t, 3.4, 5.2))
    pos = Vector((K.lin(-1.8, 1.2, kd), K.lin(-9.0, -1.5, kd), K.lin(1.0, 1.6, kd) + 1.2 * kh))
    bers = Vector((K.lin(0.6, -0.3, kd), K.lin(8.0, 12.0, kd), K.lin(1.2, 2.0, kd) + 1.6 * kh))
    K.guarda(cam, pos, bers, math.radians(K.lin(-3, 2, kd) + 4 * math.sin(math.pi * kh)))
    fuoco.location = (0, 7.5, 1.5)

K.rendi(sc, uscita, fotogrammi, prepara)
if os.environ.get('BL_MASTER'):
    prepara(4.4); K.salva_master(os.path.join(QUI, 'A10-volumetric-light.blend'))
