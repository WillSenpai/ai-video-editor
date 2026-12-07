# A03 · Glass Refraction Universe (Blender Cycles, profilo «vetro»)
# Uso: blender.exe -b -P scena.py -- <cartella_png> [fotogrammi | tutti]   (BL_PROFILO, BL_PERC, BL_CAMPIONI, BL_MASTER=1)
import bpy, os, sys, math, random
QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(QUI, '..', '..', 'lib'))
import bl_comune as K
from mathutils import Vector

cfg = K.configurazione(QUI)
C = cfg['concept']; D = C['durata_s']
uscita, fotogrammi = K.argomenti(); uscita = uscita or os.path.join(QUI, 'frames')
sc = K.scena(cfg, D, profilo=os.environ.get('BL_PROFILO', 'vetro'))
sc.cycles.volume_bounces = 1; sc.cycles.volume_step_rate = 2.0
sc.cycles.sample_clamp_indirect = 8.0   # niente lucciole sulle facce colpite dal fascio
sc.view_settings.exposure = 0.45
rnd = random.Random(3)

def lin_rgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)
PAL = {k: lin_rgb(v) for k, v in C['palette'].items()}

# ------------------------------------------------------------------ mondo quasi nero blu
w = bpy.data.worlds.new('mondo'); sc.world = w; nt = K.nodi(w)
bg = nt.nodes.new('ShaderNodeBackground'); o = nt.nodes.new('ShaderNodeOutputWorld')
bg.inputs[0].default_value = (*[c * 0.02 for c in PAL['blu']], 1); nt.links.new(bg.outputs[0], o.inputs[0])

# ------------------------------------------------------------------ vetro dispersivo: tre BSDF vetro, una per canale
def vetro(nome, tinta=(1, 1, 1), rough=0.0):
    m = bpy.data.materials.new(nome); nt = K.nodi(m)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    ior = {(1, 0, 0): 1.49, (0, 1, 0): 1.52, (0, 0, 1): 1.555}
    somma = None
    for canale, n in ior.items():
        g = nt.nodes.new('ShaderNodeBsdfGlass'); g.distribution = 'MULTI_GGX'
        g.inputs['Color'].default_value = (canale[0] * tinta[0], canale[1] * tinta[1], canale[2] * tinta[2], 1)
        g.inputs['IOR'].default_value = n; g.inputs['Roughness'].default_value = rough
        if somma is None: somma = g.outputs[0]
        else:
            a = nt.nodes.new('ShaderNodeAddShader'); nt.links.new(somma, a.inputs[0]); nt.links.new(g.outputs[0], a.inputs[1]); somma = a.outputs[0]
    nt.links.new(somma, out.inputs[0])
    return m

def prisma(nome, lato, alt, mat):
    r = lato / math.sqrt(3)
    v = []
    for z in (0, alt):
        for k in range(3):
            a = math.pi / 2 + 2 * math.pi * k / 3
            v.append((r * math.cos(a), r * math.sin(a), z))
    f = [(0, 2, 1), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)]
    ob = K.mesh(nome, v, f, mat)
    b = ob.modifiers.new('smusso', 'BEVEL'); b.width = lato * 0.04; b.segments = 4
    ob.modifiers.new('sudd', 'SUBSURF').levels = 0
    ob.cycles.is_caustics_caster = True
    return ob

mv = vetro('vetro'); mv_t = vetro('vetro_turchese', (0.75, 1.0, 0.97)); mv_a = vetro('vetro_ambra', (1.0, 0.86, 0.6)); mv_r = vetro('vetro_rosa', (1.0, 0.8, 0.9), 0.02)

PRISMI = [  # nome, lato, altezza, (x, y), angolo iniziale, velocità (rad/s), materiale
    ('P0', 0.95, 2.3, (0.0, 0.0), -0.40, 0.22, mv),   # a 4,2 s una faccia è quasi perpendicolare al fascio: niente riflesso radente
    ('P1', 0.7, 1.7, (-2.3, 1.5), 1.1, -0.3, mv_t),
    ('P2', 0.8, 2.9, (2.4, 2.3), 0.2, 0.18, mv_a),
    ('P3', 0.55, 1.2, (-1.2, -1.6), 2.0, 0.4, mv),
    ('P4', 0.6, 2.0, (3.6, -0.6), 0.9, -0.25, mv_r),
    ('P5', 0.75, 2.6, (-4.2, 3.4), 0.0, 0.2, mv_a),
]
OGG = []
for nome, lato, alt, (x, y), a0, vel, m in PRISMI:
    ob = prisma(nome, lato, alt, m); ob.location = (x, y, 0.001); OGG.append((ob, a0, vel))
SFERE = [('S0', 0.42, (1.15, -1.0), mv_t), ('S1', 0.28, (-1.7, -0.3), mv), ('S2', 0.62, (2.9, 0.9), mv),
         ('S3', 0.2, (0.5, 1.6), mv_r), ('S4', 0.33, (-0.6, -2.6), mv_a), ('S5', 0.5, (-3.3, 0.6), mv)]
SF = []
for nome, r, (x, y), m in SFERE:
    s = K.uv_sfera(nome, r, 96, 48, m); s.location = (x, y, r); s.cycles.is_caustics_caster = True; SF.append((s, r, x, y))

# ------------------------------------------------------------------ piano d'ardesia e fondale curvo emissivo
pav, bp = K.principled('ardesia', (0.035, 0.045, 0.06), 0.16, 0.0)
pv = K.piano('pavimento', 60, 60, pav); pv.cycles.is_caustics_receiver = True
fm = bpy.data.materials.new('fondale'); fnt = K.nodi(fm)
tc = fnt.nodes.new('ShaderNodeTexCoord'); sep = fnt.nodes.new('ShaderNodeSeparateXYZ')
rampa = fnt.nodes.new('ShaderNodeValToRGB'); em = fnt.nodes.new('ShaderNodeEmission'); fo = fnt.nodes.new('ShaderNodeOutputMaterial')
fnt.links.new(tc.outputs['Generated'], sep.inputs[0]); fnt.links.new(sep.outputs['X'], rampa.inputs[0])
cr = rampa.color_ramp
cr.elements[0].position = 0.0; cr.elements[0].color = (*PAL['blu'], 1)
cr.elements[1].position = 1.0; cr.elements[1].color = (*PAL['blu'], 1)
e2 = cr.elements.new(0.38); e2.color = (*PAL['turchese'], 1)
e3 = cr.elements.new(0.62); e3.color = (*PAL['ambra'], 1)
e4 = cr.elements.new(0.8); e4.color = (*PAL['rosa'], 1)
fnt.links.new(rampa.outputs[0], em.inputs['Color']); em.inputs['Strength'].default_value = 0.06
fnt.links.new(em.outputs[0], fo.inputs[0])
# fondale: arco di cilindro alto, dietro la scena (y positivo), con raccordo al pavimento
v, f = [], []
SEG = 64
for i in range(SEG + 1):
    a = math.radians(-70 + 140 * i / SEG)
    x, y = 14 * math.sin(a), 14 * math.cos(a) - 4
    v += [(x, y, 0), (x, y, 9)]
for i in range(SEG):
    f.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
fondale = K.mesh('fondale', v, f, fm, liscia=True)
fondale.visible_shadow = False

# ------------------------------------------------------------------ volume limitato: rende visibili i fasci
vm = bpy.data.materials.new('nebbia'); vnt = K.nodi(vm)
pv_ = vnt.nodes.new('ShaderNodeVolumePrincipled'); vo = vnt.nodes.new('ShaderNodeOutputMaterial')
pv_.inputs['Density'].default_value = float(os.environ.get('BL_NEBBIA', '0.045')); pv_.inputs['Anisotropy'].default_value = 0.35
vnt.links.new(pv_.outputs[0], vo.inputs['Volume'])
cubo_v = [(-9, -7, 0.002), (9, -7, 0.002), (9, 9, 0.002), (-9, 9, 0.002), (-9, -7, 5), (9, -7, 5), (9, 9, 5), (-9, 9, 5)]
cubo_f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
neb = K.mesh('nebbia', cubo_v, cubo_f, vm); neb.visible_shadow = False

# ------------------------------------------------------------------ fascio principale e ventaglio spettrale
def spot(nome, colore, potenza, apertura):
    ld = bpy.data.lights.new(nome, 'SPOT'); ld.energy = potenza; ld.color = colore
    ld.spot_size = math.radians(apertura); ld.spot_blend = 0.55; ld.shadow_soft_size = 0.02
    ob = bpy.data.objects.new(nome, ld); sc.collection.objects.link(ob); return ob, ld

fascio, fascio_d = spot('fascio', (1.0, 0.88, 0.72), 0, 1.5)
fascio_d.cycles.is_caustics_light = True
ORIGINE_FASCIO = Vector((-7.5, 0.9, 1.35))
SPETTRO = [(1.0, 0.08, 0.05), (1.0, 0.45, 0.02), (1.0, 0.9, 0.05), (0.1, 1.0, 0.25), (0.05, 0.45, 1.0), (0.45, 0.1, 1.0)]
VENTAGLIO = [spot('spettro%d' % i, c, 0, 1.6) for i, c in enumerate(SPETTRO)]

key, key_d = spot('chiave', (0.85, 0.92, 1.0), 260, 60); key_d.shadow_soft_size = 1.5   # luce fredda dall'alto per i bordi
ld = bpy.data.lights.new('controluce', 'AREA'); ld.energy = 0; ld.size = 6; ld.color = (0.55, 0.9, 1.0)
contro = bpy.data.objects.new('controluce', ld); sc.collection.objects.link(contro)
contro.location = (0, 7, 4); contro.rotation_euler = (math.radians(-60), 0, 0)

def punta(ob, da, verso):
    ob.location = da
    ob.rotation_mode = 'QUATERNION'; ob.rotation_quaternion = (Vector(verso) - Vector(da)).to_track_quat('-Z', 'Y')

cam = K.camera('camera', 28)
cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = 2.4
fuoco = bpy.data.objects.new('fuoco', None); sc.collection.objects.link(fuoco); cam.data.dof.focus_object = fuoco

def chiavi(t, kf):   # [(t, valore)] con interpolazione sine.inOut tra le chiavi
    if t <= kf[0][0]: return kf[0][1]
    for (t0, a), (t1, b) in zip(kf, kf[1:]):
        if t <= t1:
            k = K.sine_io(K.fase(t, t0, t1))
            return tuple(x + (y - x) * k for x, y in zip(a, b)) if isinstance(a, tuple) else a + (b - a) * k
    return kf[-1][1]

def prepara(t):
    # rotazioni: rallentano nella conclusione (integrale della velocità con frenata morbida)
    frena = lambda tt: tt if tt < 5.2 else 5.2 + (tt - 5.2) * (1 - 0.5 * K.fase(tt, 5.2, D))
    for ob, a0, vel in OGG:
        ob.rotation_euler = (0, 0, a0 + vel * frena(t))
    # accensioni progressive
    acc = K.expo_out(K.fase(t, 0.25, 1.4))
    fascio_d.energy = 650000 * acc   # spot stretto: la potenza è quella di un punto luce, il cono ne lascia passare poca
    contro.data.energy = 60 * K.smooth(K.fase(t, 0.6, 2.2))
    key_d.energy = 900 * K.smooth(K.fase(t, 0.3, 1.8)); punta(key, (1.5, -3.0, 8.0), (0.0, 0.5, 0.0))
    P0 = OGG[0][0]; ang = P0.rotation_euler.z
    punta(fascio, ORIGINE_FASCIO, (0.0, 0.0, 1.05))
    # ventaglio: esce dal lato destro del prisma, devia con la rotazione, si apre nell'hero
    apertura = K.expo_out(K.fase(t, 3.75, 4.6)) * (1 - 0.25 * K.fase(t, 5.6, D))
    intens = K.smooth(K.fase(t, 3.6, 4.2)) * (0.85 + 0.15 * math.sin(t * 7))
    dev = -0.28 + 0.55 * math.sin(ang * 1.5)              # deviazione legata alla rotazione del prisma
    for i, (ob, d) in enumerate(VENTAGLIO):
        k = (i - 2.5) / 2.5
        a = dev + k * 0.34 * apertura
        bersaglio = (5 * math.cos(a), 5 * math.sin(a), -0.9 - 0.12 * k)   # verso il piano: lo spettro si posa a terra
        punta(ob, (0.66 * math.cos(dev), 0.66 * math.sin(dev), 1.05), bersaglio)   # fuori dal vetro: dentro, il vetro blocca i raggi d'ombra
        d.energy = 260000 * intens
    # camera: avanza bassa, carrello laterale tra i prismi, giro nell'hero, quiete finale
    pos = chiavi(t, [(0.0, (-4.2, -8.0, 1.5)), (1.6, (-2.6, -6.9, 1.7)), (3.8, (0.4, -6.3, 2.0)), (5.2, (2.2, -5.6, 2.6)), (D, (1.4, -6.0, 2.4))])
    bers = chiavi(t, [(0.0, (-1.4, 0.8, 0.8)), (1.6, (-0.9, 0.6, 0.8)), (3.8, (0.5, 0.5, 0.7)), (5.2, (1.6, 0.6, 0.4)), (D, (1.1, 0.5, 0.5))])
    K.guarda(cam, pos, bers, math.radians(chiavi(t, [(0, -3.0), (3.8, 1.5), (D, 0.0)])))
    fuoco.location = chiavi(t, [(0, (-1.7, -0.3, 0.3)), (2.5, (0.0, 0.0, 1.0)), (D, (0.0, 0.0, 1.0))])

K.rendi(sc, uscita, fotogrammi, prepara)
if os.environ.get('BL_MASTER'):
    prepara(4.6); K.salva_master(os.path.join(QUI, 'A03-glass-refraction.blend'))
