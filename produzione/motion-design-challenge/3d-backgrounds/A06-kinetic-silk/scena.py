# A06 · Kinetic Silk Ribbons (Blender Cycles)
# Quattro nastri satinati: linee centrali parametriche (treccia → passaggio davanti alla camera → nodo torico 2,3),
# sezione con pieghe, torsione lungo il nastro. Mesh con topologia fissa, coordinate aggiornate a ogni fotogramma.
# Uso: blender.exe -b -P scena.py -- <cartella_png> [fotogrammi | tutti]
import bpy, os, sys, math
QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(QUI, '..', '..', 'lib'))
import bl_comune as K
from mathutils import Vector, Matrix

cfg = K.configurazione(QUI)
C = cfg['concept']; D = C['durata_s']
uscita, fotogrammi = K.argomenti(); uscita = uscita or os.path.join(QUI, 'frames')
sc = K.scena(cfg, D)

def lin_rgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)
PAL = {k: lin_rgb(v) for k, v in C['palette'].items()}

# mondo: blu notte a gradiente verticale
w = bpy.data.worlds.new('mondo'); sc.world = w; nt = K.nodi(w)
tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); rp = nt.nodes.new('ShaderNodeValToRGB')
bg = nt.nodes.new('ShaderNodeBackground'); o = nt.nodes.new('ShaderNodeOutputWorld')
nt.links.new(tc.outputs['Generated'], sp.inputs[0]); nt.links.new(sp.outputs['Z'], rp.inputs[0])
f = PAL['fondo']
rp.color_ramp.elements[0].position = 0.4; rp.color_ramp.elements[0].color = (f[0] * 0.6, f[1] * 0.6, f[2] * 0.6, 1)
rp.color_ramp.elements[1].position = 0.62; rp.color_ramp.elements[1].color = (f[0] * 6.0, f[1] * 6.0, f[2] * 7.0, 1)
nt.links.new(rp.outputs[0], bg.inputs[0]); nt.links.new(bg.outputs[0], o.inputs[0])

# fondale: alone blu notte dietro i nastri (solo in camera)
fm = bpy.data.materials.new('alone'); fnt = K.nodi(fm)
ftc = fnt.nodes.new('ShaderNodeTexCoord'); fmp = fnt.nodes.new('ShaderNodeMapping'); fmp.inputs['Scale'].default_value = (0.03, 0.05, 1)
fgr = fnt.nodes.new('ShaderNodeTexGradient'); fgr.gradient_type = 'SPHERICAL'; fe = fnt.nodes.new('ShaderNodeEmission'); fo = fnt.nodes.new('ShaderNodeOutputMaterial')
fnt.links.new(ftc.outputs['Object'], fmp.inputs[0]); fnt.links.new(fmp.outputs[0], fgr.inputs[0])
fmix = fnt.nodes.new('ShaderNodeMix'); fmix.data_type = 'RGBA'
fmix.inputs[6].default_value = (0, 0, 0, 1); fmix.inputs[7].default_value = (f[0] * 9, f[1] * 9, f[2] * 10, 1)
fnt.links.new(fgr.outputs['Fac'], fmix.inputs['Factor']); fnt.links.new(fmix.outputs[2], fe.inputs['Color']); fe.inputs['Strength'].default_value = 0.35
fnt.links.new(fe.outputs[0], fo.inputs[0])
fondale = K.piano('fondale', 90, 50, fm); fondale.location = (0, 26, 0.5); fondale.rotation_euler = (math.pi / 2, 0, 0)
fondale.visible_glossy = False; fondale.visible_diffuse = False; fondale.visible_shadow = False

# luci: chiave calda dall'alto a sinistra, controluce fredda, riempimento basso rosa
def area(nome, pos, verso, energia, colore, dim):
    ld = bpy.data.lights.new(nome, 'AREA'); ld.energy = energia; ld.color = colore; ld.size = dim
    ob = bpy.data.objects.new(nome, ld); sc.collection.objects.link(ob)
    ob.location = pos; ob.rotation_mode = 'QUATERNION'; ob.rotation_quaternion = (Vector(verso) - Vector(pos)).to_track_quat('-Z', 'Y')
area('chiave', (-4, -5, 6), (0, 0, 0), 1400, (1.0, 0.9, 0.8), 4)
area('contro', (3, 6, 3), (0, 0, 0), 1800, (0.6, 0.8, 1.0), 5)
area('riempi', (2, -6, -3), (0, 0, 0), 300, (1.0, 0.6, 0.75), 6)

# nastri
N_S, N_W = 420, 9
NASTRI = [('rosa', 0.0), ('oro', 1.0), ('arancio', 2.0), ('azzurro', 3.0)]
OGG = []
for nome, k in NASTRI:
    m, b = K.principled('raso_' + nome, PAL[nome], 0.26, 0.0, **{'Anisotropic': 0.8, 'Sheen Weight': 0.7, 'Sheen Roughness': 0.3, 'Specular IOR Level': 0.6})
    b.inputs['Sheen Tint'].default_value = (1, 0.95, 0.9, 1)
    tg = m.node_tree.nodes.new('ShaderNodeTangent'); tg.direction_type = 'UV_MAP'
    m.node_tree.links.new(tg.outputs[0], b.inputs['Tangent'])
    vert = [(0, 0, 0)] * (N_S * N_W)
    facce = [(i * N_W + j, i * N_W + j + 1, (i + 1) * N_W + j + 1, (i + 1) * N_W + j) for i in range(N_S - 1) for j in range(N_W - 1)]
    ob = K.mesh('nastro_' + nome, vert, facce, m, liscia=True)
    uv = ob.data.uv_layers.new(name='UVMap')
    for p in ob.data.polygons:
        for li, vi in zip(p.loop_indices, p.vertices):
            uv.data[li].uv = ((vi // N_W) / (N_S - 1), (vi % N_W) / (N_W - 1))
    OGG.append((ob, k))

def treccia(i, s, t):
    # treccia attorno all'asse x: eliche con raggio alternato (sopra/sotto) che si inseguono
    x = (s - 0.5) * 13.0
    th = 2 * math.pi * 1.6 * s + i * math.pi / 2 + t * 0.9
    r = 0.75 + 0.35 * math.sin(2 * math.pi * 3.2 * s + i * 1.7 + t * 0.6)
    y = r * math.cos(th) + 0.25 * math.sin(2 * math.pi * s * 2 + t)
    z = r * math.sin(th) * 0.8 + 0.4 * math.sin(2 * math.pi * (s * 1.3 - t * 0.12))
    return Vector((x, y, z))

def nodo(i, s, t):
    # nodo torico (2,3); ogni nastro è sfasato nel tubo: quattro trefoli dello stesso nodo
    th = 2 * math.pi * s + t * 0.35
    R, rr = 1.45, 0.58
    fi = i * math.pi / 2 + th * 1.5
    rq = R + rr * math.cos(3 * th)
    c = Vector((rq * math.cos(2 * th), rq * math.sin(2 * th), rr * math.sin(3 * th)))
    c += Vector((math.cos(fi) * math.cos(2 * th), math.cos(fi) * math.sin(2 * th), math.sin(fi))) * 0.18
    return Matrix.Rotation(math.radians(72), 3, 'X') @ c

def centro(i, s, t):
    k_in = K.fase(t, 0.0 + i * 0.18, 1.7 + i * 0.18)
    testa = K.lin(0.5 - i * 0.07, 1.0, 1 - (1 - k_in) ** 3)   # al fotogramma 0 i nastri sono già in parte srotolati            # ingresso: il nastro si srotola da sinistra
    ss = min(s, max(testa, 0.0))
    p = treccia(i, ss, t)
    # hero: il nastro oro si stacca e passa davanti alla camera (spinge verso -y lungo un arco)
    if i == 1:
        kh = math.sin(math.pi * K.fase(t, 3.3, 5.0))
        bump = math.exp(-((s - K.lin(0.0, 1.0, K.fase(t, 3.3, 5.0))) / 0.22) ** 2)
        p += Vector((0, -5.4 * kh * bump, 0.5 * kh * bump))
    # trasformazione nel nodo torico
    kn = K.cubic_io(K.fase(t, 4.4 + i * 0.12, 6.0 + i * 0.12))
    if kn > 0:
        p = p.lerp(nodo(i, s, t), kn)
    return p

def aggiorna_nastro(ob, i, t):
    cs = [centro(i, j / (N_S - 1), t) for j in range(N_S)]
    co = []
    for j in range(N_S):
        a = cs[max(j - 1, 0)]; b = cs[min(j + 1, N_S - 1)]
        T = (b - a); T = T.normalized() if T.length > 1e-6 else Vector((1, 0, 0))
        n0 = T.cross(Vector((0, 0.3, 1))).normalized()
        s = j / (N_S - 1)
        tw = 2 * math.pi * 1.25 * s + t * 0.7 + i
        W = Matrix.Rotation(tw, 3, T) @ n0
        Bn = T.cross(W)
        larg = 0.34 * min(1.0, s * 14, (1 - s) * 14) + 0.02                     # estremità rastremate
        for q in range(N_W):
            u = q / (N_W - 1) - 0.5
            piega = 0.035 * math.sin(math.pi * 3 * u + s * 46 + t * 3.1 + i) * (0.6 + 0.4 * math.sin(s * 9 + t))
            v = cs[j] + W * (u * larg) + Bn * (piega - 0.05 * u * u)
            co += [v.x, v.y, v.z]
    ob.data.vertices.foreach_set('co', co); ob.data.update()

cam = K.camera('camera', 35)
cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = 2.0; cam.data.dof.focus_distance = 9.0

def prepara(t):
    for ob, i in OGG:
        aggiorna_nastro(ob, int(i), t)
    kd = K.sine_io(K.fase(t, 0, D))
    kn = K.cubic_io(K.fase(t, 4.4, 6.4))
    pos = Vector((K.lin(-1.2, 0.2, kd), K.lin(-9.6, -8.4, kd) + 1.6 * kn, K.lin(0.6, 1.2, kd)))
    K.guarda(cam, pos, (K.lin(0.4, 0.0, kd), 0, K.lin(0.0, -0.35, kn)), math.radians(K.lin(-4, 2, kd)))
    cam.data.dof.focus_distance = (pos - Vector((0, 0, 0))).length

K.rendi(sc, uscita, fotogrammi, prepara)
if os.environ.get('BL_MASTER'):
    prepara(4.2); K.salva_master(os.path.join(QUI, 'A06-kinetic-silk.blend'))
