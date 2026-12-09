# Rete neurale 3D (William 07/12/2026: «voglio una motion graphics migliore e nuova in stile AI»): sostituisce la rete
# piatta a nodi neri di «una AI, dentro, è fatta solo di numeri… e questi numeri si chiamano pesi» (21,96-28,93 s).
# Verticale: 5 strati ad anello impilati in altezza, il segnale sale dal basso. Fondo nero del reel, bagliore blu.
# Blender 4.4, EEVEE con bagliore nel compositore → PNG 1080×1920 a 30 fps in <uscita>/f####.png.
# Tempo locale 0 = 21,96 s della voce (T(13)); le parole sono quelle della voce montata (dati/caption.json).
# Uso: blender -b -P rete-ai.py -- <cartella> [fotogrammi di prova]
import bpy, sys, os, math, random
from mathutils import Vector
sys.path.insert(0, r'C:/Users/William Casotto/AI Video Editor/strumenti/blender')
import kit_blender as kb

QUI = os.path.dirname(os.path.abspath(__file__))
uscita, prova = kb.argomenti(os.path.join(QUI, 'rete'))
FPS, T0 = 30, 21.96
F = lambda t: 1 + round((t - T0) * FPS)               # secondi della voce → fotogramma
DENTRO, NUMERI, IMPARATI, ADDESTR, NUMERI2, PESI, FINE_T = 23.40, 24.63, 25.12, 26.06, 27.84, 28.66, 30.86
FINE = F(FINE_T)
random.seed(20261207)
BLU = (0.03, 0.22, 1.0); AZZURRO = (0.45, 0.68, 1.0); BIANCO = (0.9, 0.93, 1.0)

sc = kb.nuova_scena(uscita, 1080, 1920, fps=FPS, fine=FINE)
sc.render.engine = 'BLENDER_EEVEE_NEXT'
sc.eevee.taa_render_samples = 32
sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 0.15
kb.mondo_colore((0.0035, 0.0035, 0.0048), 1.0)     # #0b0b0e, il nero dei capitoli del reel
sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'   # neon: AgX spegneva il blu

def emissivo(nome, colore, forza):
    m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    e = nt.nodes.new('ShaderNodeEmission'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(e.outputs[0], o.inputs[0]); e.inputs[0].default_value = (*colore, 1); e.inputs[1].default_value = forza
    return m, e
nodo_m, nodo_e = emissivo('nodi', AZZURRO, 1.3)
arco_m, arco_e = emissivo('archi', BLU, 0.9)
impulso_m, _ = emissivo('impulsi', BIANCO, 28.0)
numero_m, numero_e = emissivo('numeri', BIANCO, 2.4)

# ---------------------------------------------------------------- rete: strati ad anello
STRATI = [(5, 0.85, -2.5), (8, 1.25, -1.25), (8, 1.4, 0.0), (8, 1.25, 1.25), (3, 0.6, 2.5)]   # (nodi, raggio, quota)
rete = bpy.data.objects.new('rete', None); sc.collection.objects.link(rete)
NODI = []
for s, (n, r, z) in enumerate(STRATI):
    for k in range(n):
        a = 2 * math.pi * k / n + s * 0.4
        NODI.append((s, Vector((r * math.cos(a), r * math.sin(a), z))))
sfera = kb.sfera('nodo-base', 0.07, seg=32, anelli=16, mat=nodo_m); sfera.parent = rete
nodi_ob = []
for i, (s, p) in enumerate(NODI):
    ob = sfera if i == 0 else bpy.data.objects.new(f'nodo{i}', sfera.data)
    if i: sc.collection.objects.link(ob); ob.parent = rete
    ob.location = p; nodi_ob.append(ob)
    # i nodi nascono strato per strato dal basso, con un piccolo rimbalzo
    t = 22.06 + s * 0.22 + (i % 8) * 0.025
    for o_, sc_ in ((ob, 1.0),):
        kb.anima(o_, 'scale', [(1, (0, 0, 0)), (F(t), (0, 0, 0)), (F(t + 0.18), (1.25 * sc_,) * 3), (F(t + 0.3), (sc_,) * 3)])

# archi: curve con il «disegno» (bevel_factor_end) che parte dal nodo di sotto
ARCHI = []
for s in range(len(STRATI) - 1):
    giu = [(i, p) for i, (ss, p) in enumerate(NODI) if ss == s]; su = [(i, p) for i, (ss, p) in enumerate(NODI) if ss == s + 1]
    for i, p in giu:
        for j, q in su:
            if random.random() < 0.62 or s in (0, 3): ARCHI.append((s, p, q))
for e, (s, p, q) in enumerate(ARCHI):
    cu = bpy.data.curves.new(f'arco{e}', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 0.005; cu.bevel_resolution = 1
    sp = cu.splines.new('POLY'); sp.points.add(1); sp.points[0].co = (*p, 1); sp.points[1].co = (*q, 1)
    ob = bpy.data.objects.new(f'arco{e}', cu); sc.collection.objects.link(ob); ob.parent = rete; cu.materials.append(arco_m)
    t = 22.4 + s * 0.24 + random.random() * 0.2
    kb.anima(cu, 'bevel_factor_end', [(1, 0.0), (F(t), 0.0), (F(t + 0.35), 1.0)])

# impulsi: onde di segnale che salgono strato per strato, da «numeri» fino alla fine
imp_base = kb.sfera('impulso-base', 0.038, seg=16, anelli=8, mat=impulso_m); imp_base.parent = rete; imp_base.scale = (0, 0, 0)
ONDE = [NUMERI - 0.1 + 0.42 * k for k in range(14)]
n_imp = 0
for w, ts in enumerate(ONDE):
    for s in range(len(STRATI) - 1):
        scelti = random.sample([a for a in ARCHI if a[0] == s], 4)
        for (_, p, q) in scelti:
            ob = bpy.data.objects.new(f'imp{n_imp}', imp_base.data); sc.collection.objects.link(ob); ob.parent = rete; n_imp += 1
            t0 = ts + s * 0.3; t1 = t0 + 0.3
            kb.anima(ob, 'location', [(F(t0), tuple(p)), (F(t1), tuple(q))])
            kb.anima(ob, 'scale', [(1, (0, 0, 0)), (F(t0) + 1, (1, 1, 1)), (F(t1) - 1, (0, 0, 0))])
            for fc in ob.animation_data.action.fcurves:   # kb.anima(interpolazione=) cambia TUTTE le curve dell'oggetto: qui una per una
                for k in fc.keyframe_points: k.interpolation = 'LINEAR' if fc.data_path == 'location' else 'CONSTANT'

# numeri (i pesi): sui collegamenti, sempre rivolti alla camera; cambiano durante «l'addestramento», poi si fermano
cam = kb.camera(pos=(0, -9.5, 0.6), bersaglio=(0, 0, 0), lente=34)
cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 36
font = bpy.data.fonts.load(r'C:/Windows/Fonts/consolab.ttf') if os.path.exists(r'C:/Windows/Fonts/consolab.ttf') else bpy.data.fonts.load(r'C:/Windows/Fonts/seguibl.ttf')
NUM = []
SCELTI = []                                           # 9 archi con i punti dei numeri ben distanziati (in x e in quota)
for a in random.sample([a for a in ARCHI if a[0] in (0, 1, 2, 3)], len(ARCHI) // 2):
    m = a[1].lerp(a[2], 0.5)
    if all(abs(m.x - n.x) > 0.95 or abs(m.z - n.z) > 0.6 for n in (b[1].lerp(b[2], 0.5) for b in SCELTI)): SCELTI.append(a)
    if len(SCELTI) == 9: break
for k, (s, p, q) in enumerate(SCELTI):
    cu = bpy.data.curves.new(f'num{k}', 'FONT'); cu.font = font; cu.size = 0.24; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    v = random.uniform(-1, 1); cu.body = f'{v:+.2f}'
    ob = bpy.data.objects.new(f'num{k}', cu); sc.collection.objects.link(ob); ob.parent = rete; cu.materials.append(numero_m)
    ob.location = p.lerp(q, 0.5) + Vector((0, -0.4, 0.1))
    c = ob.constraints.new('TRACK_TO'); c.target = cam; c.track_axis = 'TRACK_Z'; c.up_axis = 'UP_Y'
    t = NUMERI - 0.08 + k * 0.035
    kb.anima(ob, 'scale', [(1, (0, 0, 0)), (F(t), (0, 0, 0)), (F(t + 0.16), (1.2, 1.2, 1.2)), (F(t + 0.28), (1, 1, 1)),
                           (F(PESI - 0.05), (1, 1, 1)), (F(PESI + 0.1), (1.35, 1.35, 1.35)), (F(PESI + 0.3), (1.2, 1.2, 1.2))])
    NUM.append((cu, v, k))
def cifre(scena, *_):
    f = scena.frame_current
    for cu, v, k in NUM:
        if F(IMPARATI) <= f < F(NUMERI2):             # «imparati durante l'addestramento»: i valori si aggiustano
            passo = (f - F(IMPARATI)) // 3
            r = random.Random(k * 1000 + passo).uniform(-1, 1)
            mix = min(1.0, (f - F(IMPARATI)) / (F(NUMERI2) - F(IMPARATI)))
            val = r * (1 - mix) + v * mix
        else:
            val = v
        testo = f'{val:+.2f}'
        if cu.body != testo: cu.body = testo
bpy.app.handlers.frame_change_pre.append(cifre)

# su «pesi»: tutta la rete si accende e i numeri diventano blu
kb.anima(arco_e.inputs[1], 'default_value', [(1, 0.9), (F(PESI - 0.04), 0.9), (F(PESI + 0.04), 5.0), (F(PESI + 0.5), 2.0), (FINE, 2.0)])
kb.anima(nodo_e.inputs[1], 'default_value', [(1, 1.3), (F(DENTRO), 1.3), (F(DENTRO + 0.1), 4.0), (F(DENTRO + 0.5), 1.3), (F(PESI - 0.04), 1.3), (F(PESI + 0.04), 8.0), (F(PESI + 0.5), 3.0)])
kb.anima(numero_e.inputs[0], 'default_value', [(F(PESI - 0.04), (*BIANCO, 1)), (F(PESI + 0.06), (*AZZURRO, 1))])
kb.anima(numero_e.inputs[1], 'default_value', [(1, 2.4), (F(PESI - 0.04), 2.4), (F(PESI + 0.06), 6.0), (F(PESI + 0.5), 4.0)])

# ---------------------------------------------------------------- camera: si avvicina su «dentro», gira attorno alla rete
perno = bpy.data.objects.new('perno', None); sc.collection.objects.link(perno)
cam.constraints.clear(); cam.parent = perno
cam.location = (0, -9.5, 0.6); cam.rotation_euler = (math.radians(86.4), 0, 0)
kb.anima(perno, 'rotation_euler', [(1, math.radians(-25)), (FINE, math.radians(55))], interpolazione='LINEAR', indice=2)
kb.anima(cam, 'location', [(1, (0, -11.0, 0.6)), (F(DENTRO - 0.2), (0, -9.4, 0.5)), (F(NUMERI - 0.1), (0, -7.6, 0.3)),
                           (F(ADDESTR + 0.6), (0, -7.0, 0.3)), (F(PESI - 0.3), (0, -8.0, 0.4)), (FINE, (0, -8.6, 0.4))])
for k in cam.animation_data.action.fcurves[0].keyframe_points: pass
kb.anima(rete, 'rotation_euler', [(1, math.radians(-4)), (FINE, math.radians(4))], interpolazione='LINEAR', indice=0)

# ---------------------------------------------------------------- bagliore nel compositore
sc.use_nodes = True; nt = sc.node_tree; nt.nodes.clear()
rl = nt.nodes.new('CompositorNodeRLayers'); gl = nt.nodes.new('CompositorNodeGlare'); out = nt.nodes.new('CompositorNodeComposite')
gl.glare_type = 'BLOOM'; gl.quality = 'HIGH'; gl.threshold = 1.0; gl.size = 6; gl.mix = 0.0
nt.links.new(rl.outputs['Image'], gl.inputs['Image']); nt.links.new(gl.outputs['Image'], out.inputs['Image'])

kb.salva_e_renderizza(uscita, 'rete-ai', prova)
