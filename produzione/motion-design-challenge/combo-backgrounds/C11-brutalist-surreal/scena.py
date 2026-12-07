# C11 · Brutalist Architecture × Surrealism (Blender Cycles). Monoliti di cemento su acqua a specchio sotto un cielo
# pastello. Principale: torre a finestre ritmate i cui piani levitano separati nell'hero. Secondari: arco monumentale che
# incornicia il sole, blocchi a sbalzo, cubi sospesi, scala che sale nel cielo verso una porta, sfera di cemento, acqua.
import bpy, os, sys, math, random
QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(QUI, '..', '..', 'lib'))
import bl_comune as K
from mathutils import Vector

cfg = K.configurazione(QUI)
C = cfg['concept']; D = C['durata_s']
uscita, fotogrammi = K.argomenti(); uscita = uscita or os.path.join(QUI, 'frames')
sc = K.scena(cfg, D)
rnd = random.Random(21)

def lin_rgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)
PAL = {k: lin_rgb(v) for k, v in C['palette'].items()}

# cielo: gradiente verticale pesca → lilla → blu polvere (direzione dei raggi)
w = bpy.data.worlds.new('mondo'); sc.world = w; nt = K.nodi(w)
tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); rp = nt.nodes.new('ShaderNodeValToRGB')
bg = nt.nodes.new('ShaderNodeBackground'); o = nt.nodes.new('ShaderNodeOutputWorld')
nt.links.new(tc.outputs['Generated'], sp.inputs[0]); nt.links.new(sp.outputs['Z'], rp.inputs[0])
e = rp.color_ramp.elements; e[0].position = 0.49; e[0].color = (*PAL['pesca'], 1); e[1].position = 0.62; e[1].color = (*PAL['cielo'], 1)
m = e.new(0.535); m.color = (*PAL['lilla'], 1)   # gradiente stretto vicino all'orizzonte: si vede in camera
nt.links.new(rp.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 1.2; nt.links.new(bg.outputs[0], o.inputs[0])

def cemento(nome, tono=1.0):
    mat, b = K.principled(nome, tuple(c * tono for c in PAL['cemento']), 0.82, 0.0)
    t = mat.node_tree
    nz = t.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 3.5; nz.inputs['Detail'].default_value = 8
    nz2 = t.nodes.new('ShaderNodeTexNoise'); nz2.inputs['Scale'].default_value = 60
    mx = t.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 0.35
    mx.inputs[6].default_value = (*[c * tono for c in PAL['cemento']], 1)
    t.links.new(nz.outputs['Color'], mx.inputs[7]); t.links.new(mx.outputs[2], b.inputs['Base Color'])
    bp = t.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.15; t.links.new(nz2.outputs['Fac'], bp.inputs['Height']); t.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return mat
CEM, CEM2, BUIO = cemento('cemento'), cemento('cemento_scuro', 0.72), K.principled('finestra', (0.02, 0.02, 0.03), 0.3)[0]

def box(nome, dim, mat, pos=(0, 0, 0)):
    x, y, z = [d / 2 for d in dim]
    v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    ob = K.mesh(nome, v, f, mat); ob.location = pos
    bv = ob.modifiers.new('b', 'BEVEL'); bv.width = 0.03; bv.segments = 2
    return ob

# acqua a specchio con increspatura
acq, ab = K.principled('acqua', tuple(c * 0.25 for c in PAL['cielo']), 0.04, 0.0, **{'Specular IOR Level': 0.8})
at = acq.node_tree
wv = at.nodes.new('ShaderNodeTexWave'); wv.inputs['Scale'].default_value = 1.2; wv.inputs['Distortion'].default_value = 4
WAVE_PH = wv.inputs['Phase Offset']
abp = at.nodes.new('ShaderNodeBump'); abp.inputs['Strength'].default_value = 0.05
at.links.new(wv.outputs['Fac'], abp.inputs['Height']); at.links.new(abp.outputs['Normal'], ab.inputs['Normal'])
K.piano('acqua', 200, 200, acq)

# torre: 8 piani, ognuno un oggetto (corpo + nastro di finestre)
PIANI = []
for i in range(8):
    g = bpy.data.objects.new('piano%d' % i, None); sc.collection.objects.link(g)
    corpo = box('pc%d' % i, (2.6, 2.6, 0.62), CEM); corpo.parent = g
    for k in range(6):
        for lato in (-1, 1):
            fw = box('f%d_%d_%d' % (i, k, lato), (0.26, 0.05, 0.34), BUIO, (-1.0 + k * 0.4, lato * 1.31, 0.0)); fw.parent = g
    PIANI.append(g)
TORRE = Vector((0.6, 2.0, 0))
# arco monumentale
arco = bpy.data.objects.new('arco', None); sc.collection.objects.link(arco)
for nome, dim, pos in (('a1', (0.9, 0.9, 6.0), (-2.4, 0, 3.0)), ('a2', (0.9, 0.9, 6.0), (2.4, 0, 3.0)), ('a3', (5.7, 0.9, 1.1), (0, 0, 6.55))):
    box(nome, dim, CEM2, pos).parent = arco
arco.location = (-5.4, 7.5, 0); arco.rotation_euler = (0, 0, 0.25)
# blocchi a sbalzo
sbalzi = [box('s%d' % i, dim, CEM, pos) for i, (dim, pos) in enumerate([((4.2, 1.6, 0.7), (4.6, 1.0, 2.2)), ((1.4, 3.2, 0.6), (5.8, 2.5, 3.6)), ((3.0, 1.2, 1.2), (4.0, 3.6, 0.6))])]
# cubi sospesi e sfera
cubi = [box('c%d' % i, (s, s, s), CEM if i % 2 else CEM2, (0, 0, 0)) for i, s in enumerate([0.7, 0.45, 1.0, 0.35, 0.6])]
CUBI_P = [Vector((rnd.uniform(-7, 7), rnd.uniform(0, 9), rnd.uniform(2.5, 6.5))) for _ in cubi]
sfera = K.uv_sfera('sfera', 0.9, 64, 32, CEM2); sfera.location = (-2.0, -0.6, 0.9)
# scala che sale nel cielo verso una porta
scala = bpy.data.objects.new('scala', None); sc.collection.objects.link(scala)
for k in range(14): box('g%d' % k, (1.0, 0.45, 0.22), CEM, (0, k * 0.42, 0.3 + k * 0.32)).parent = scala
porta = box('porta', (1.2, 0.15, 2.0), CEM2, (0, 14 * 0.42 + 0.2, 0.3 + 14 * 0.32 + 1.0)); porta.parent = scala
vano = box('vano', (0.8, 0.2, 1.6), K.emissivo('luce_porta', PAL['pesca'], 6.0)[0], (0, 14 * 0.42 + 0.2, 0.3 + 14 * 0.32 + 0.9)); vano.parent = scala
scala.location = (-8.4, 2.5, 0); scala.rotation_euler = (0, 0, -0.35)
# sole
solM, _ = K.emissivo('sole', PAL['sole'], 3.5)
sole = K.uv_sfera('sole', 1.6, 48, 24, solM); sole.location = (-5.4, 18, 3.6); sole.visible_shadow = False

ld = bpy.data.lights.new('sole_luce', 'SUN'); ld.energy = 3.5; ld.color = (1.0, 0.86, 0.72); ld.angle = math.radians(3)
lob = bpy.data.objects.new('sole_luce', ld); sc.collection.objects.link(lob); lob.rotation_euler = (math.radians(62), 0, math.radians(200))

cam = K.camera('camera', 32)
cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = 8; cam.data.dof.focus_distance = 16

def prepara(t):
    WAVE_PH.default_value = t * 0.6
    lev = K.cubic_io(K.fase(t, 3.4, 4.6)) * (1 - K.cubic_io(K.fase(t, 5.3, 6.6)))
    for i, g in enumerate(PIANI):
        ki = K.back_out(K.fase(t, -0.7 + i * 0.1, -0.2 + i * 0.1), 1.6)            # la torre si costruisce piano per piano
        z = 0.31 + i * 0.64 + lev * i * 0.55 + 0.06 * math.sin(t * 1.6 + i) * lev
        g.location = (TORRE.x + lev * 0.25 * math.sin(i * 1.7), TORRE.y + lev * 0.2 * math.cos(i * 1.3), z + (1 - ki) * 6)
        g.rotation_euler = (0, 0, lev * (0.35 * math.sin(i * 0.9 + 0.5)) + 0.02 * math.sin(t + i))
        g.scale = (1, 1, max(0.001, min(1, ki)))
    for k, (c, p) in enumerate(zip(cubi, CUBI_P)):
        c.location = p + Vector((0, 0, 0.25 * math.sin(t * 0.9 + k * 1.3) + 0.6 * lev))
        c.rotation_euler = (t * 0.3 + k, t * 0.22 + k * 0.5, t * 0.15)
    sfera.location = (-2.0, -0.6, 0.9 + 1.4 * K.sine_io(K.fase(t, 1.5, 3.0)) * (1 - 0.3 * lev) + 0.15 * math.sin(t * 1.2))
    sole.location = (-5.4, 18, 3.6 + 0.6 * K.sine_io(K.fase(t, 0, D)))
    kd = K.sine_io(K.fase(t, 0, D)); kh = math.sin(math.pi * K.fase(t, 3.2, 5.2))
    K.guarda(cam, (K.lin(4.5, -1.5, kd), K.lin(-13.5, -12.0, kd), K.lin(2.0, 2.8, kd) + 2.2 * kh), (K.lin(-0.5, 0.0, kd), 4.0, K.lin(2.6, 3.2, kd) + 1.4 * kh), 0)

K.rendi(sc, uscita, fotogrammi, prepara)
if os.environ.get('BL_MASTER'):
    prepara(4.4); K.salva_master(os.path.join(QUI, 'C11-brutalist-surreal.blend'))
