# C07 · Memphis × 3D Clay (Blender Cycles). Forme Memphis in plastilina (bump a impronta, sottosuperficie leggera)
# su uno studio pastello a pois. Principale: squiggle di plastilina (tubo su percorso ondulato che si contorce).
# Secondari: sfera, prisma triangolare, anello, pillola, zigzag, puntini, cilindro a righe.
# Hero: le forme saltano ad arco e si scambiano di posto (sfalsate), squash all'atterraggio.
import bpy, os, sys, math
QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(QUI, '..', '..', 'lib'))
import bl_comune as K
from mathutils import Vector, Matrix

cfg = K.configurazione(QUI)
C = cfg['concept']; D = C['durata_s']
uscita, fotogrammi = K.argomenti(); uscita = uscita or os.path.join(QUI, 'frames')
sc = K.scena(cfg, D)
sc.view_settings.look = 'AgX - Punchy'   # colori della plastilina pieni

def lin_rgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)
PAL = {k: lin_rgb(v) for k, v in C['palette'].items()}

w = bpy.data.worlds.new('mondo'); sc.world = w; nt = K.nodi(w)
bg = nt.nodes.new('ShaderNodeBackground'); o = nt.nodes.new('ShaderNodeOutputWorld')
bg.inputs[0].default_value = (*PAL['fondo'], 1); bg.inputs[1].default_value = 0.5; nt.links.new(bg.outputs[0], o.inputs[0])

def argilla(nome, col, motivo=None):
    m, b = K.principled(nome, col, 0.62, 0.0, **{'Subsurface Weight': 0.12, 'Sheen Weight': 0.25})
    b.inputs['Subsurface Radius'].default_value = (0.5, 0.35, 0.25)
    t = m.node_tree
    # impronta: onde distorte + rumore fine nel bump
    wv = t.nodes.new('ShaderNodeTexWave'); wv.inputs['Scale'].default_value = 9; wv.inputs['Distortion'].default_value = 7; wv.inputs['Detail'].default_value = 3
    nz = t.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 40
    mx = t.nodes.new('ShaderNodeMath'); mx.operation = 'ADD'
    t.links.new(wv.outputs['Fac'], mx.inputs[0]); t.links.new(nz.outputs['Fac'], mx.inputs[1])
    bp = t.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.12; bp.inputs['Distance'].default_value = 0.02
    t.links.new(mx.outputs[0], bp.inputs['Height']); t.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    if motivo == 'righe':   # righe di plastilina di un altro colore
        tc = t.nodes.new('ShaderNodeTexCoord'); sp = t.nodes.new('ShaderNodeSeparateXYZ'); mm = t.nodes.new('ShaderNodeMath'); mm.operation = 'SINE'
        mu = t.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = 22
        t.links.new(tc.outputs['Object'], sp.inputs[0]); t.links.new(sp.outputs['Z'], mu.inputs[0]); t.links.new(mu.outputs[0], mm.inputs[0])
        cr = t.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.interpolation = 'CONSTANT'; cr.color_ramp.elements[0].color = (*col, 1); cr.color_ramp.elements[1].position = 0.5; cr.color_ramp.elements[1].color = (*PAL['nero'], 1)
        t.links.new(mm.outputs[0], cr.inputs[0]); t.links.new(cr.outputs[0], b.inputs['Base Color'])
    return m

# studio: pavimento e fondale curvo a pois
fm = bpy.data.materials.new('studio'); fnt = K.nodi(fm)
pb = fnt.nodes.new('ShaderNodeBsdfPrincipled'); fo = fnt.nodes.new('ShaderNodeOutputMaterial'); fnt.links.new(pb.outputs[0], fo.inputs[0])
pb.inputs['Roughness'].default_value = 0.8
tc = fnt.nodes.new('ShaderNodeTexCoord'); mp = fnt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (0.95, 0.95, 0.95)
vor = fnt.nodes.new('ShaderNodeTexVoronoi'); vor.feature = 'F1'; vor.inputs['Randomness'].default_value = 0.0
fnt.links.new(tc.outputs['Object'], mp.inputs[0]); fnt.links.new(mp.outputs[0], vor.inputs['Vector'])
cr = fnt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.interpolation = 'CONSTANT'
cr.color_ramp.elements[0].color = (*PAL['viola'], 1); cr.color_ramp.elements[1].position = 0.2; cr.color_ramp.elements[1].color = (*PAL['fondo'], 1)
fnt.links.new(vor.outputs['Distance'], cr.inputs[0]); fnt.links.new(cr.outputs[0], pb.inputs['Base Color'])
v, f = [], []
NX, NY = 40, 40
for j in range(NY + 1):
    s = j / NY
    if s < 0.6: y, z = -12 + s / 0.6 * 20, 0.0
    else:
        a = (s - 0.6) / 0.4 * math.pi / 2; y, z = 8 + 6 * math.sin(a), 6 * (1 - math.cos(a))
    for i in range(NX + 1): v.append((-18 + 36 * i / NX, y, z))
for j in range(NY):
    for i in range(NX):
        a = j * (NX + 1) + i; f.append((a, a + 1, a + NX + 2, a + NX + 1))
K.mesh('studio', v, f, fm, liscia=True)

def area(nome, pos, verso, energia, colore, dim):
    ld = bpy.data.lights.new(nome, 'AREA'); ld.energy = energia; ld.color = colore; ld.size = dim
    ob = bpy.data.objects.new(nome, ld); sc.collection.objects.link(ob)
    ob.location = pos; ob.rotation_mode = 'QUATERNION'; ob.rotation_quaternion = (Vector(verso) - Vector(pos)).to_track_quat('-Z', 'Y')
area('tetto', (0, -1, 9), (0, 0, 0), 1600, (1, 0.97, 0.94), 8)
area('chiave', (-6, -6, 5), (0, 0, 0.5), 1100, (1, 0.9, 0.82), 4)
area('bordo', (6, 5, 3), (0, 0, 0.5), 600, (0.85, 0.9, 1.0), 3)

# geometrie
def tubo(nome, mat, N=220, M=24, raggio=0.26):
    vv = [(0, 0, 0)] * (N * M)
    ff = [(i * M + j, i * M + (j + 1) % M, (i + 1) * M + (j + 1) % M, (i + 1) * M + j) for i in range(N - 1) for j in range(M)]
    ob = K.mesh(nome, vv, ff, mat, liscia=True); ob.modifiers.new('sudd', 'SUBSURF').render_levels = 1
    return ob, N, M, raggio
def aggiorna_tubo(T, punti):
    ob, N, M, r0 = T; co = []
    for i in range(N):
        a = punti[max(i - 1, 0)]; b = punti[min(i + 1, N - 1)]; Tg = (b - a).normalized()
        n0 = Tg.cross(Vector((0, 0, 1))); n0 = n0.normalized() if n0.length > 1e-4 else Vector((1, 0, 0)); b0 = Tg.cross(n0)
        s = i / (N - 1); r = r0 * min(1, s * 12, (1 - s) * 12) ** 0.5
        for j in range(M):
            th = 2 * math.pi * j / M; p = punti[i] + (n0 * math.cos(th) + b0 * math.sin(th)) * r
            co += [p.x, p.y, p.z]
    ob.data.vertices.foreach_set('co', co); ob.data.update()

squig = tubo('squiggle', argilla('rosa', PAL['rosa']))
zig = tubo('zigzag', argilla('giallo', PAL['giallo']), N=160, raggio=0.13)
sfera = K.uv_sfera('sfera', 0.62, 64, 32, argilla('blu', PAL['blu'])); sfera.modifiers.new('s', 'SUBSURF').render_levels = 1
def prisma(nome, mat, lato=1.3, alt=0.6):
    r = lato / math.sqrt(3); vv = []
    for z in (-alt / 2, alt / 2):
        for k in range(3): a = math.pi / 2 + 2 * math.pi * k / 3; vv.append((r * math.cos(a), r * math.sin(a), z))
    ob = K.mesh(nome, vv, [(0, 2, 1), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)], mat)
    bv = ob.modifiers.new('b', 'BEVEL'); bv.width = 0.12; bv.segments = 5; ob.modifiers.new('s', 'SUBSURF').render_levels = 1; return ob
tri = prisma('triangolo', argilla('verde', PAL['verde']))
def toro(nome, mat, R=0.55, r=0.2):
    vv, ff = [], []; S, A = 64, 24
    for i in range(S):
        u = 2 * math.pi * i / S
        for j in range(A): q = 2 * math.pi * j / A; vv.append(((R + r * math.cos(q)) * math.cos(u), (R + r * math.cos(q)) * math.sin(u), r * math.sin(q)))
    for i in range(S):
        for j in range(A): a = i * A + j; b = ((i + 1) % S) * A + j; ff.append((a, b, ((i + 1) % S) * A + (j + 1) % A, i * A + (j + 1) % A))
    return K.mesh(nome, vv, ff, mat, liscia=True)
anello = toro('anello', argilla('arancio', PAL['arancio']))
pillola = K.uv_sfera('pillola', 0.35, 48, 24, argilla('viola', PAL['viola'])); pillola.scale = (1.9, 1, 1)
cil_v, cil_f = [], []
for z in (0, 1.3):
    for k in range(48): a = 2 * math.pi * k / 48; cil_v.append((0.38 * math.cos(a), 0.38 * math.sin(a), z))
cil_f = [(k, (k + 1) % 48, 48 + (k + 1) % 48, 48 + k) for k in range(48)] + [tuple(range(47, -1, -1)), tuple(range(48, 96))]
cil = K.mesh('cilindro', cil_v, cil_f, argilla('azzurro', PAL['azzurro'], 'righe'), liscia=True)
bv = cil.modifiers.new('b', 'BEVEL'); bv.width = 0.08; bv.segments = 4; bv.limit_method = 'ANGLE'
puntini = [K.uv_sfera('p%d' % i, 0.12, 24, 12, argilla('nero%d' % i, PAL['nero'])) for i in range(7)]

# posti: A (sviluppo) e B (dopo lo scambio nell'hero); (x, y) a terra
OGG = [  # oggetto, semialtezza, posto A, posto B, istante d'ingresso
    (sfera, 0.62, (-3.2, 0.8), (2.6, 1.6), 0.0),
    (tri, 0.3, (2.9, 1.4), (-3.0, 0.6), 0.12),
    (anello, 0.74, (-1.4, -1.6), (1.2, -1.7), 0.24),
    (pillola, 0.35, (1.6, -1.4), (-1.3, -1.5), 0.36),
    (cil, 0.0, (3.9, -0.4), (-4.0, -0.3), 0.48),
]
def salto(t, ti, durata=0.55):
    """altezza e squash di un atterraggio: arco parabolico, poi molla smorzata."""
    if t < ti: return None
    u = (t - ti) / durata
    if u < 1: return 1.3 * 4 * u * (1 - u), 0.12 * math.sin(math.pi * u)
    tau = t - ti - durata
    return 0.0, -0.28 * math.exp(-6 * tau) * math.cos(14 * tau)

def prepara(t):
    # squiggle: onda che corre lungo il tubo (si contorce), entra srotolandosi
    kin = 1 - (1 - K.fase(t, -0.4, 0.9)) ** 3
    pts = []
    for i in range(squig[1]):
        s = i / (squig[1] - 1) * kin
        x = (s - 0.5) * 7.0
        y = 0.35 * math.sin(s * 9 - t * 3) + 0.2 * math.cos(s * 4 + t)
        z = 1.25 + 0.55 * math.sin(s * 12.6 - t * 4.2) + 0.5 * math.sin(math.pi * K.fase(t, 3.5, 4.6)) * math.sin(s * 3.14)
        pts.append(Vector((x, y + 0.2, z)))
    aggiorna_tubo(squig, pts)
    zp = []
    for i in range(zig[1]):
        s = i / (zig[1] - 1); tri_w = abs((s * 10 + t * 0.8) % 2 - 1)
        zp.append(Vector((-5.2 + s * 3.0 * K.fase(t, 0.3, 1.2, ), 2.6 + 0.0, 0.25 + 0.7 * tri_w)))
    aggiorna_tubo(zig, zp)
    for k, (ob, hr, A, B, ti) in enumerate(OGG):
        ki = K.back_out(K.fase(t, ti - 0.3, ti + 0.4), 2.2)
        # hero: scambio ad arco, sfalsato
        ts = 3.5 + k * 0.1
        ks = K.cubic_io(K.fase(t, ts, ts + 0.55))
        x = K.lin(A[0], B[0], ks); y = K.lin(A[1], B[1], ks)
        z = hr; sq = 0.0
        sj = salto(t, ts, 0.55)
        if sj: z += sj[0]; sq = sj[1]
        # rimbalzo d'ingresso
        sj0 = salto(t, ti - 0.3, 0.4)
        if sj0 and t < ts: sq += sj0[1] * 0.6
        s = max(0.001, ki)
        ob.location = (x, y, z + (1 - ki) * 2.5)
        base = ob.scale if ob is pillola else None
        sxy = (1 - sq * 0.5) * s; szz = (1 + sq) * s
        ob.scale = ((1.9 if ob is pillola else 1) * sxy, sxy, szz)
        ob.rotation_euler = (0.3 * math.sin(t + k) if ob is anello else 0, 0, k * 0.7 + t * (0.25 + 0.1 * k) + math.pi * ks)
        if ob is anello: ob.rotation_euler = (math.radians(70), 0, t * 0.8)
    for i, p in enumerate(puntini):
        a = i / 7 * math.pi * 2 + t * 0.4; kk = K.back_out(K.fase(t, 0.6 + i * 0.07, 1.0 + i * 0.07), 2.5)
        p.location = (math.cos(a) * 4.6, 0.4 + math.sin(a) * 2.6, 0.12 + 0.2 * abs(math.sin(t * 3 + i)))
        p.scale = (max(0.001, kk),) * 3
    kd = K.sine_io(K.fase(t, 0, D)); kh = math.sin(math.pi * K.fase(t, 3.4, 5.0))
    K.guarda(cam, (K.lin(-1.4, 1.4, kd), K.lin(-10.4, -9.6, kd) + 1.0 * kh, K.lin(4.2, 3.6, kd) + 0.6 * kh), (0, 0.2, 0.8), 0)

cam = K.camera('camera', 42)
cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = 5.0; cam.data.dof.focus_distance = 11
K.rendi(sc, uscita, fotogrammi, prepara)
if os.environ.get('BL_MASTER'):
    prepara(4.0); K.salva_master(os.path.join(QUI, 'C07-memphis-clay.blend'))
