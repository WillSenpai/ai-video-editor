# A09 · Inflatable 3D Geometry (Blender Cycles)
# Superellissoidi e ciambella in plastica lucida pastello. Fisica coreografata in forma chiusa (funzione di t):
# caduta con stretch, impatto con squash a molla smorzata, rimbalzi; hero: il cuscino centrale si gonfia (back.out)
# e spinge via le altre forme che si schiacciano di lato. Nessuna simulazione cotta: deterministico e modificabile.
import bpy, os, sys, math, random
QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(QUI, '..', '..', 'lib'))
import bl_comune as K
from mathutils import Vector

cfg = K.configurazione(QUI)
C = cfg['concept']; D = C['durata_s']
uscita, fotogrammi = K.argomenti(); uscita = uscita or os.path.join(QUI, 'frames')
sc = K.scena(cfg, D)
rnd = random.Random(4)

def lin_rgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)
PAL = {k: lin_rgb(v) for k, v in C['palette'].items()}

w = bpy.data.worlds.new('mondo'); sc.world = w; nt = K.nodi(w)
bg = nt.nodes.new('ShaderNodeBackground'); o = nt.nodes.new('ShaderNodeOutputWorld')
bg.inputs[0].default_value = (*PAL['fondo'], 1); bg.inputs[1].default_value = 0.35; nt.links.new(bg.outputs[0], o.inputs[0])

# studio: pavimento e fondale curvo pastello (un solo pezzo, raccordato)
fm, fb = K.principled('studio', PAL['fondo'], 0.55, 0.0)
v, f = [], []
NX, NY = 40, 40
for j in range(NY + 1):
    s = j / NY
    if s < 0.6: y, z = -14 + s / 0.6 * 22, 0.0
    else:
        a = (s - 0.6) / 0.4 * math.pi / 2
        y, z = 8 + 6 * math.sin(a), 6 * (1 - math.cos(a))
    for i in range(NX + 1):
        v.append((-20 + 40 * i / NX, y, z))
for j in range(NY):
    for i in range(NX):
        a = j * (NX + 1) + i
        f.append((a, a + 1, a + NX + 2, a + NX + 1))
K.mesh('studio', v, f, fm, liscia=True)

def area(nome, pos, verso, energia, colore, dim):
    ld = bpy.data.lights.new(nome, 'AREA'); ld.energy = energia; ld.color = colore; ld.size = dim
    ob = bpy.data.objects.new(nome, ld); sc.collection.objects.link(ob)
    ob.location = pos; ob.rotation_mode = 'QUATERNION'; ob.rotation_quaternion = (Vector(verso) - Vector(pos)).to_track_quat('-Z', 'Y')
area('tetto', (0, -1, 9), (0, 0, 0), 1500, (1, 0.97, 0.95), 8)
area('chiave', (-6, -6, 4), (0, 0, 0.5), 900, (1, 0.92, 0.85), 4)
area('bordo', (6, 4, 3), (0, 0, 0.5), 700, (0.8, 0.9, 1.0), 3)

def plastica(nome, col):
    m, b = K.principled(nome, col, 0.14, 0.0, **{'Coat Weight': 1.0, 'Coat Roughness': 0.05, 'Subsurface Weight': 0.08})
    b.inputs['Subsurface Radius'].default_value = (0.6, 0.4, 0.3)
    return m

def superellissoide(nome, mat, e1, e2, a=(1, 1, 1), seg=96, anelli=48):
    sg = lambda x, e: math.copysign(abs(x) ** e, x)
    vv, ff = [], []
    for i in range(anelli + 1):
        ph = -math.pi / 2 + math.pi * i / anelli
        for j in range(seg):
            th = -math.pi + 2 * math.pi * j / seg
            vv.append((a[0] * sg(math.cos(ph), e1) * sg(math.cos(th), e2), a[1] * sg(math.cos(ph), e1) * sg(math.sin(th), e2), a[2] * sg(math.sin(ph), e1)))
    for i in range(anelli):
        for j in range(seg):
            p = i * seg + j; q = i * seg + (j + 1) % seg
            ff.append((p, q, q + seg, p + seg))
    ob = K.mesh(nome, vv, ff, mat, liscia=True)
    ob.modifiers.new('sudd', 'SUBSURF').render_levels = 1
    return ob

def ciambella(nome, mat, R=0.72, r=0.34, seg=96, anelli=40):
    vv, ff = [], []
    for i in range(seg):
        u = 2 * math.pi * i / seg
        for j in range(anelli):
            vv_ = 2 * math.pi * j / anelli
            vv.append(((R + r * math.cos(vv_)) * math.cos(u), (R + r * math.cos(vv_)) * math.sin(u), r * math.sin(vv_)))
    for i in range(seg):
        for j in range(anelli):
            a = i * anelli + j; b = ((i + 1) % seg) * anelli + j
            ff.append((a, b, b - j + (j + 1) % anelli, a - j + (j + 1) % anelli))
    ob = K.mesh(nome, vv, ff, mat, liscia=True); ob.modifiers.new('sudd', 'SUBSURF').render_levels = 1
    return ob

# forme: (oggetto, semialtezza a riposo, posto a terra (x, y), istante di caduta, altezza di partenza)
F = [
    (superellissoide('sfera', plastica('corallo', PAL['corallo']), 1, 1, (0.62, 0.62, 0.62)), 0.62, (-2.6, 0.6), -0.42, 4.2),
    (superellissoide('cuscino', plastica('rosa', PAL['rosa']), 0.38, 0.38, (0.75, 0.75, 0.48)), 0.48, (2.4, 0.9), -0.12, 4.6),
    (ciambella('ciambella', plastica('azzurro', PAL['azzurro'])), 0.34, (-0.9, -1.9), 0.18, 4.0),
    (superellissoide('capsula', plastica('viola', PAL['viola']), 0.75, 1, (1.05, 0.45, 0.45)), 0.45, (1.1, -1.6), 0.42, 4.4),
]
HERO = superellissoide('cuscino_grande', plastica('giallo', PAL['giallo']), 0.45, 0.45, (1.25, 1.25, 0.85))
ROT0 = [rnd.uniform(-0.6, 0.6) for _ in F]

G = 9.8
def caduta(t, t0, h0, h_riposo):
    """(z, stretch, squash) per una caduta libera da h0 con impatto e rimbalzi smorzati."""
    tc = t0 + math.sqrt(2 * (h0 - h_riposo) / G)
    if t < t0: return h0, 0.0, 0.0
    if t < tc:
        tt = t - t0; vel = G * tt
        return h0 - 0.5 * G * tt * tt, min(0.22, vel * 0.022), 0.0
    tau = t - tc
    rimb = 0.55 * math.exp(-2.6 * tau) * abs(math.sin(5.2 * tau))
    sq = 0.32 * math.exp(-5.0 * tau) * math.cos(15 * tau)            # molla smorzata: schiaccia, poi rimbalza in su
    return h_riposo + rimb, 0.0, sq

def prepara(t):
    gonfia = K.back_out(K.fase(t, 3.55, 4.6), 2.2)                      # hero: gonfiaggio con overshoot
    resp = 0.025 * math.sin(t * 3.4) * K.fase(t, 4.6, 5.4)
    sgonfio = 0.06 + 0.94 * gonfia
    piatto = 0.72 + 0.28 * gonfia                                     # da sgonfio è un telo piatto e largo
    grinze = 0.03 * math.sin(t * 9) * (1 - K.fase(t, 3.55, 3.9))
    HERO.scale = (piatto * (1 + resp + grinze), piatto * (1 + resp - grinze), max(0.05, sgonfio * (1 - resp * 1.5)))
    HERO.location = (0.0, 1.6, 0.85 * HERO.scale[2])
    HERO.rotation_euler = (0, 0, 0.3 + 0.25 * gonfia + 0.1 * math.sin(t * 0.8))
    raggio_hero = 1.25 * max(sgonfio, 0.3)
    for k, (ob, hr, (x, y), t0, h0) in enumerate(F):
        z, st, sq = caduta(t, t0, h0, hr)
        # spinta dell'hero: quando il bordo arriva, la forma scivola via con uno schiaccio laterale
        d0 = Vector((x, y - 1.6, 0)); dist0 = d0.length; u = d0.normalized()
        contatto = K.fase(t, 3.55 + 0.25 * (dist0 - 1.2), 4.5 + 0.2 * dist0)
        spinta = 1.45 * K.back_out(contatto, 1.2) * K.fase(raggio_hero, 0.3, 1.25)
        colpo = math.sin(math.pi * K.fase(t, 3.7 + 0.25 * (dist0 - 1.2), 4.3 + 0.25 * (dist0 - 1.2)))
        pos = Vector((x, y, 0)) + u * spinta
        hop = 0.35 * colpo
        # breve scambio laterale (sviluppo): la sfera rotola contro la ciambella
        if k == 0:
            r1 = K.cubic_io(K.fase(t, 1.9, 2.8)); pos += Vector((1.0 * r1, -1.2 * r1, 0))
        if k == 2:
            urto = math.sin(math.pi * K.fase(t, 2.6, 3.1)); pos += Vector((0.35 * urto, -0.25 * urto, 0)); sq += 0.18 * urto
        ob.location = (pos.x, pos.y, z + hop - hr * sq * 0.6)
        lat = 0.22 * colpo
        ob.scale = (1 - st * 0.5 + sq * 0.6 + lat, 1 - st * 0.5 + sq * 0.6 - lat * 0.5, 1 + st - sq)
        giro = ROT0[k] + (0.9 * K.cubic_io(K.fase(t, 1.9, 2.8)) * (k == 0)) + 0.5 * colpo
        ob.rotation_euler = (0.25 * colpo * (k % 2), 0.0, giro)
    kd = K.sine_io(K.fase(t, 0, D)); kh = K.cubic_io(K.fase(t, 3.4, 5.0))
    K.guarda(cam, (K.lin(-1.2, 1.4, kd), K.lin(-10.5, -9.6, kd) - 2.4 * kh, K.lin(3.4, 3.9, kd) + 1.0 * kh), (0, 0.4, K.lin(0.9, 0.7, kd)), 0)

cam = K.camera('camera', 45)
cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = 4.0; cam.data.dof.focus_distance = 11
K.rendi(sc, uscita, fotogrammi, prepara)
if os.environ.get('BL_MASTER'):
    prepara(4.3); K.salva_master(os.path.join(QUI, 'A09-inflatable-geometry.blend'))
