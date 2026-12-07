# A01 · Liquid Chrome / Iridescent World (Blender Cycles)
# Uso: blender.exe -b -P scena.py -- <cartella_png> [fotogrammi 1,60,120-130 | tutti]
#      variabili: BL_PROFILO (veloce|pieno), BL_PERC (percentuale risoluzione), BL_CAMPIONI, BL_MASTER=1 salva il .blend
import bpy, os, sys, math, random
QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(QUI, '..', '..', 'lib'))
import bl_comune as K
from mathutils import Vector, Quaternion

cfg = K.configurazione(QUI)
C = cfg['concept']
D = C['durata_s']
uscita, fotogrammi = K.argomenti()
uscita = uscita or os.path.join(QUI, 'frames')
sc = K.scena(cfg, D)
rnd = random.Random(11)

def hexrgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)   # sRGB → lineare
PAL = {k: hexrgb(v) for k, v in C['palette'].items()}

# ------------------------------------------------------------------ mondo: gradiente viola profondo, quasi nero in basso
w = bpy.data.worlds.new('mondo'); sc.world = w; nt = K.nodi(w)
coord = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ')
ramp = nt.nodes.new('ShaderNodeValToRGB'); bg = nt.nodes.new('ShaderNodeBackground'); out = nt.nodes.new('ShaderNodeOutputWorld')
nt.links.new(coord.outputs['Generated'], sep.inputs[0]); nt.links.new(sep.outputs['Z'], ramp.inputs[0])
ramp.color_ramp.elements[0].position = 0.45; ramp.color_ramp.elements[0].color = (0.002, 0.0015, 0.004, 1)
ramp.color_ramp.elements[1].position = 0.75; ramp.color_ramp.elements[1].color = (0.03, 0.008, 0.07, 1)
nt.links.new(ramp.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 1.0
nt.links.new(bg.outputs[0], out.inputs[0])

# ------------------------------------------------------------------ fondo: alone viola dietro il soggetto (solo in camera)
fm = bpy.data.materials.new('alone'); fnt = K.nodi(fm)
ftc = fnt.nodes.new('ShaderNodeTexCoord'); fgr = fnt.nodes.new('ShaderNodeTexGradient'); fgr.gradient_type = 'SPHERICAL'
fmap = fnt.nodes.new('ShaderNodeMapping'); fmap.inputs['Scale'].default_value = (0.045, 0.075, 1)
framp = fnt.nodes.new('ShaderNodeValToRGB')
framp.color_ramp.elements[0].position = 0.0; framp.color_ramp.elements[0].color = (0, 0, 0, 1)
framp.color_ramp.elements[1].position = 1.0; framp.color_ramp.elements[1].color = (*PAL['viola'], 1)
mid = framp.color_ramp.elements.new(0.55); mid.color = (PAL['magenta'][0] * 0.25, PAL['magenta'][1] * 0.25, PAL['magenta'][2] * 0.35, 1)
framp.color_ramp.elements[0].position = 0.25
fe = fnt.nodes.new('ShaderNodeEmission'); fe.inputs['Strength'].default_value = 0.085
fo = fnt.nodes.new('ShaderNodeOutputMaterial')
fnt.links.new(ftc.outputs['Object'], fmap.inputs[0]); fnt.links.new(fmap.outputs[0], fgr.inputs[0])
fnt.links.new(fgr.outputs['Fac'], framp.inputs[0]); fnt.links.new(framp.outputs[0], fe.inputs['Color']); fnt.links.new(fe.outputs[0], fo.inputs[0])
fondo = K.piano('fondo', 60, 40, fm); fondo.location = (0, 16, 0.5); fondo.rotation_euler = (math.pi / 2, 0, 0)
fondo.visible_glossy = False; fondo.visible_diffuse = False; fondo.visible_shadow = False

# gocce lontane, sfocate dalla profondità di campo: parallax e scala
goc_mat, gb = K.principled('gocce', (0.9, 0.9, 0.95), 0.05, 1.0)
gb.inputs['Thin Film Thickness'].default_value = 520.0
GOCCE = []
for i in range(26):
    g = K.uv_sfera('goccia%d' % i, rnd.uniform(0.06, 0.2), 32, 16, goc_mat)
    base = Vector((rnd.uniform(-9, 9), rnd.uniform(3, 12), rnd.uniform(-3.5, 4.0)))
    GOCCE.append((g, base, rnd.uniform(0.1, 0.35), rnd.uniform(0, 6.28)))

# ------------------------------------------------------------------ anello di pannelli emissivi (solo nei riflessi)
rig = bpy.data.objects.new('rig_luci', None); sc.collection.objects.link(rig)
colori = [PAL['viola'], PAL['ciano'], PAL['magenta'], PAL['arancio'], PAL['viola'], PAL['ciano'], PAL['magenta'], PAL['arancio']]
for i, col in enumerate(colori):
    m, _ = K.emissivo('pannello%d' % i, col, 9.0)
    pn = K.piano('pannello%d' % i, 1.6 if i % 2 else 2.8, 7.0, m)
    a = 2 * math.pi * i / len(colori)
    pn.location = (6.5 * math.cos(a), 6.5 * math.sin(a), 1.2)
    pn.rotation_euler = (math.pi / 2, 0, a + math.pi / 2)
    pn.visible_camera = False; pn.visible_shadow = False
    pn.parent = rig
# pannello a gradiente dietro la camera: il centro del metallo riflette colore invece del vuoto
dm = bpy.data.materials.new('dietro'); dnt = K.nodi(dm)
dtc = dnt.nodes.new('ShaderNodeTexCoord'); dsep = dnt.nodes.new('ShaderNodeSeparateXYZ'); drm = dnt.nodes.new('ShaderNodeValToRGB')
de = dnt.nodes.new('ShaderNodeEmission'); do_ = dnt.nodes.new('ShaderNodeOutputMaterial')
dnt.links.new(dtc.outputs['Generated'], dsep.inputs[0]); dnt.links.new(dsep.outputs['X'], drm.inputs[0])
drm.color_ramp.elements[0].color = (*PAL['magenta'], 1); drm.color_ramp.elements[1].color = (*PAL['ciano'], 1)
dmid = drm.color_ramp.elements.new(0.5); dmid.color = (PAL['viola'][0] * 0.6, PAL['viola'][1] * 0.6, PAL['viola'][2] * 0.6, 1)
dnt.links.new(drm.outputs[0], de.inputs['Color']); de.inputs['Strength'].default_value = 1.1; dnt.links.new(de.outputs[0], do_.inputs[0])
dietro = K.piano('dietro', 34, 14, dm); dietro.location = (0, -16, 1.5); dietro.rotation_euler = (math.pi / 2, 0, math.pi)
dietro.visible_camera = False; dietro.visible_shadow = False
m, _ = K.emissivo('tetto', (1.0, 0.92, 0.95), 3.0)
tetto = K.piano('tetto', 7, 7, m); tetto.location = (0, 0, 7.5); tetto.rotation_euler = (math.pi, 0, 0)
tetto.visible_camera = False; tetto.visible_shadow = False
m, _ = K.emissivo('striscia', (1.0, 1.0, 1.0), 14.0)
striscia = K.piano('striscia', 0.25, 9, m); striscia.parent = rig
striscia.location = (0, 7.0, 3.5); striscia.rotation_euler = (math.radians(70), 0, 0); striscia.visible_camera = False

# ------------------------------------------------------------------ metallo liquido: metaball + film sottile + bump 4D
mat, b = K.principled('cromo_iridescente', (0.92, 0.92, 0.95), 0.035, 1.0)
b.inputs['Thin Film Thickness'].default_value = 560.0
b.inputs['Thin Film IOR'].default_value = 1.38
mnt = mat.node_tree
tc = mnt.nodes.new('ShaderNodeTexCoord')
noise = mnt.nodes.new('ShaderNodeTexNoise'); noise.noise_dimensions = '4D'
noise.inputs['Scale'].default_value = 2.2; noise.inputs['Detail'].default_value = 3.0; noise.inputs['Roughness'].default_value = 0.45
bump = mnt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.18; bump.inputs['Distance'].default_value = 0.08
mnt.links.new(tc.outputs['Object'], noise.inputs['Vector']); mnt.links.new(noise.outputs['Fac'], bump.inputs['Height'])
mnt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
NOISE_W = noise.inputs['W']

mb = bpy.data.metaballs.new('liquido'); mb.resolution = 0.12; mb.render_resolution = 0.022; mb.threshold = 0.6
mb.materials.append(mat)
liq = bpy.data.objects.new('liquido', mb); sc.collection.objects.link(liq)
N = 16
EL = []
for i in range(N):
    e = mb.elements.new(); e.type = 'ELLIPSOID'; e.stiffness = 2.0; e.radius = 0.6
    EL.append(e)

# posizioni di partenza sparse (seme fisso) e piccoli scarti interni del nucleo
SPARSE = [Vector((rnd.uniform(-2.6, 2.6), rnd.uniform(-1.5, 1.5), rnd.uniform(-1.2, 1.3))) for _ in range(N)]
NUCLEO = [Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))).normalized() * rnd.uniform(0.05, 0.32) for _ in range(N)]
RITARDO = [rnd.uniform(0, 0.28) for _ in range(N)]
ONDA = list(range(0, N, 3))            # gocce che viaggiano sotto la superficie (6)
ORBITE = [Quaternion(Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))).normalized(), rnd.uniform(0, 6.28)) for _ in range(N)]

def asse_toro(t):
    # il piano del toro si inclina verso la camera mentre si forma
    return Quaternion((1, 0, 0), math.radians(K.lin(15, 62, K.sine_io(K.fase(t, 3.3, 5.0)))))

def stato(i, t):
    """(posizione, raggio, scala ellissoide (x,y,z), rotazione) dell'elemento i al tempo t."""
    k = (i + 0.5) / N
    d = RITARDO[i]
    # 1) ingresso: sparse → nucleo
    ke = K.expo_out(K.fase(t, 0.05 + d, 1.35 + d))
    pos = SPARSE[i].lerp(NUCLEO[i], ke)
    r = K.lin(0.34, 0.62, ke)
    sx = sy = sz = 1.0
    # 2) onde: alcune gocce orbitano appena sotto la pelle e la gonfiano
    if i in ONDA:
        ko = K.sine_io(K.fase(t, 1.3, 1.9)) * (1 - K.sine_io(K.fase(t, 3.1, 3.5)))
        ang = (t - 1.3) * 2.1 + i
        orbita = ORBITE[i] @ Vector((math.cos(ang), math.sin(ang), 0)) * 0.78
        pos = pos.lerp(orbita, ko); r = K.lin(r, 0.46, ko)
    # respiro del nucleo (squash/stretch lento)
    resp = 1 + 0.06 * math.sin(t * 2.6) * K.fase(t, 1.2, 1.8) * (1 - K.fase(t, 3.2, 3.5))
    pos = Vector((pos.x * resp, pos.y * resp, pos.z / resp))
    # 3) morph nel toro
    ant = math.sin(math.pi * K.fase(t, 4.15, 4.4)) * 0.12   # anticipazione prima dell'esplosione
    km = K.cubic_io(K.fase(t, 3.25 + d * 0.5, 4.25 + d * 0.5))
    a = 2 * math.pi * k + t * 0.6
    sul_toro = asse_toro(t) @ Vector((1.12 * math.cos(a), 1.12 * math.sin(a), 0))
    pos = pos.lerp(sul_toro * (1 - ant * km), km); r = K.lin(r, 0.5, km); sx = 1 + 0.8 * km
    rot = asse_toro(t) @ Quaternion((0, 0, 1), a)
    # 4) hero: la corona esplode, gocce allungate sulla tangente della velocità
    # anticipazione: il toro si contrae per 0,15 s, poi la corona si libera con power3.out (niente salto al primo fotogramma)
    kh = 1 - (1 - K.fase(t, 4.32 + d * 0.25, 5.45 + d * 0.25)) ** 3
    a2 = a + kh * 0.9
    R2 = 1.12 + 0.5 * kh
    salto = 0.45 * math.sin(math.pi * kh) * (0.6 + 0.8 * ((i * 7) % 5) / 4)
    corona = asse_toro(t) @ Vector((R2 * math.cos(a2), R2 * math.sin(a2), 0))
    corona = corona.lerp(NUCLEO[i] * 0.3, 0.18 * (i % 4 == 0) * math.sin(math.pi * kh)) + Vector((0, 0, salto))
    vel = K.fase(t, 4.3, 4.6) * (1 - K.fase(t, 4.9, 5.4))     # allungamento solo mentre corrono
    if kh > 0:
        pos = pos.lerp(corona, kh)
        r = K.lin(r, 0.36 + 0.08 * ((i * 5) % 3) / 2, kh)
        sx = K.lin(sx, 1 + 1.4 * vel, kh); sy = sz = 1 - 0.25 * vel
        rot = asse_toro(t) @ Quaternion((0, 0, 1), a2 + math.pi / 2)
    # 5) conclusione: tutte al centro con rimbalzo smorzato
    kc = K.fase(t, 5.35 + d * 0.6, 6.55 + d * 0.3)
    if kc > 0:
        kb = K.back_out(kc, 1.4)
        pos = pos.lerp(NUCLEO[i] * 0.9, kb)
        r = K.lin(r, 0.61, K.smooth(kc))
        sx = K.lin(sx, 1, K.smooth(kc)); sy = K.lin(sy, 1, K.smooth(kc)); sz = sy
    # assestamento finale: piccola oscillazione verticale smorzata dell'insieme
    wob = math.exp(-3.2 * max(0, t - 6.1)) * math.sin(max(0, t - 6.1) * 16) * 0.06 * K.fase(t, 6.0, 6.15)
    pos = pos + Vector((0, 0, wob))
    return pos, r, (sx, sy, sz), rot

cam = K.camera('camera', 50)
cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = 1.3
fuoco = bpy.data.objects.new('fuoco', None); sc.collection.objects.link(fuoco)
cam.data.dof.focus_object = fuoco

def prepara(t):
    for i, e in enumerate(EL):
        pos, r, (sx, sy, sz), rot = stato(i, t)
        e.co = pos; e.radius = r
        e.size_x, e.size_y, e.size_z = 0.8 * sx, 0.8 * sy, 0.8 * sz
        e.rotation = rot
    rig.rotation_euler = (0, 0, t * 0.55)                      # i riflessi scorrono
    NOISE_W.default_value = t * 0.35
    for g, base, vel, fase0 in GOCCE:            # deriva lenta delle gocce lontane
        g.location = base + Vector((math.sin(t * vel + fase0) * 0.4, 0, t * vel * 0.3))
    # camera: avvicinamento lungo e morbido; nell'hero gira attorno alla corona invece di stringere
    kd = K.sine_io(K.fase(t, 0, 4.3))
    kh = K.cubic_io(K.fase(t, 4.1, 6.2))
    kf = K.sine_io(K.fase(t, 5.6, D))
    dist = K.lin(9.6, 6.6, kd) + 1.9 * math.sin(math.pi * kh) - 0.6 * kf
    ang = K.lin(-0.45, 0.05, kd) + 0.45 * kh
    z = K.lin(1.1, 0.45, kd) + 0.35 * math.sin(math.pi * kh)
    K.guarda(cam, (dist * math.sin(ang), -dist * math.cos(ang), z), (0, 0, 0.0), math.radians(K.lin(-2.5, 1.5, K.sine_io(K.fase(t, 0, D)))))
    fuoco.location = (0, 0, 0)

K.rendi(sc, uscita, fotogrammi, prepara)
if os.environ.get('BL_MASTER'):
    prepara(4.8); K.salva_master(os.path.join(QUI, 'A01-liquid-chrome.blend'))
