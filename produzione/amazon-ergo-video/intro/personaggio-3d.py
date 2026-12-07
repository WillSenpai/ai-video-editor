# Prova del personaggio 3D (William, 03/12/2026): uomo in completo scuro, calvo, volto nero, mano destra aperta col palmo
# in su come nell'artwork B. Corpo e rig da MPFB (MakeHuman per Blender, modelli CC0), completo male_elegantsuit01 (CC0).
# Stile: toni piatti (EEVEE, Shader to RGB), contorni neri Freestyle, luce di contorno arancione. Fondo trasparente.
#   blender -b -P personaggio-3d.py -- <cartella_uscita> [fotogrammi]
import bpy, math, os, sys
from mathutils import Vector, Matrix
sys.path.insert(0, 'C:/Users/William Casotto/AI Video Editor/strumenti/blender')
import kit_blender as kb

QUI = os.path.dirname(os.path.abspath(__file__))
uscita, fot = kb.argomenti(os.path.join(QUI, 'personaggio3d'))
ABITO = 'C:/Users/William Casotto/AI Video Editor/strumenti/blender/addons/makehuman-data/clothes/male_elegantsuit01/male_elegantsuit01.mhclo'

kb.nuova_scena(uscita, fps=30, fine=1)
bpy.ops.preferences.addon_enable(module='bl_ext.user_default.mpfb')   # read_factory_settings spegne le estensioni
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService

sc = bpy.context.scene
sc.render.engine = 'BLENDER_EEVEE_NEXT'
sc.render.film_transparent = True
sc.view_settings.view_transform = 'Standard'

# ---- corpo: uomo adulto, corporatura media-robusta
macro = TargetService.get_default_macro_info_dict()
macro.update({'gender': 1.0, 'age': 0.62, 'muscle': 0.55, 'weight': 0.58, 'height': 0.55})
corpo = HumanService.create_human(macro_detail_dict=macro)
rig = HumanService.add_builtin_rig(corpo, 'mixamo', import_weights=True)
abito = HumanService.add_mhclo_asset(ABITO, corpo, asset_type='Clothes', subdiv_levels=0)
# William 03/12: «il gomito non è umano». Deformazione a quaternioni doppi (Preserve Volume): la manica non si
# schiaccia sulla piega del gomito e non si avvita come una caramella quando l'avambraccio ruota.
for ob in bpy.data.objects:
    for md in getattr(ob, 'modifiers', []):
        if md.type == 'ARMATURE': md.use_deform_preserve_volume = True

# ---- posa (William, 03/12: «la posizione del braccio e del corpo segua l'artwork di destra»).
# Metodo dai tutorial (motion-knowledge/knowledge/personaggio-posa-da-posa-a-posa.md): camera allineata a B sui punti
# misurati, braccio con IK (gomito guidato da un pole) invece di direzioni scritte a mano, palmo in su misurato con la
# normale del palmo, posa costruita dal busto verso la mano.
from bpy_extras.object_utils import world_to_camera_view
PB = rig.pose.bones
def upd(): bpy.context.view_layer.update()
def mondo(nome, coda=False): b = PB[nome]; return rig.matrix_world @ (b.tail if coda else b.head)
def px(p): q = world_to_camera_view(sc, cam, p); return Vector((q.x * 1080, (1 - q.y) * 1920))
def ruota(nome, asse, gradi):
    """Rotazione nell'asse locale dell'osso (come R + asse due volte in Blender)."""
    b = PB[nome]; b.matrix_basis = b.matrix_basis @ Matrix.Rotation(math.radians(gradi), 4, asse)

# punti dell'artwork B (1080 × 1935, griglia su IMG_4422): spalle, base del cranio, polso, centro del palmo
B = {'testa': (545, 575), 'gomito': (300, 1700), 'spalla_d': (285, 1010), 'spalla_s': (790, 1010), 'collo': (550, 850), 'polso': (420, 1590), 'palmo': (530, 1480)}

# 1) camera: coordinate descent su posizione e puntamento finché spalle e collo proiettati cadono sui punti di B
cam = kb.camera((0.0, -2.0, 1.4), (0.0, 0, 1.3), lente=50)
def err_cam(v):
    cx, cz, p, f = v; d = float(os.environ.get('DIST', '1.0')); cam.location = (cx, -d, cz); kb.punta(cam, (cx, 0, cz - p)); cam.data.lens = f; upd()
    return ((px(mondo('mixamorig:Head', coda=True)) - Vector(B['testa'])).length + (px(mondo('mixamorig:RightArm')) - Vector(B['spalla_d'])).length + (px(mondo('mixamorig:LeftArm')) - Vector(B['spalla_s'])).length
            + (px(mondo('mixamorig:Head')) - Vector(B['collo'])).length)
def discesa(f, v, passi, giri=60):
    v = list(v); e = f(v)
    for _ in range(giri):
        meglio = False
        for i, s in enumerate(passi):
            for seg in (1, -1):
                w = v[:]; w[i] += seg * s; ew = f(w)
                if ew < e: v, e, meglio = w, ew, True
        if not meglio: passi = [s / 2 for s in passi]
    f(v); return v, e
vc, ec = discesa(err_cam, [0.0, 1.4, 0.1, 30], [0.05, 0.05, 0.05, 4], 120)
print('CAMERA', [round(x, 3) for x in vc], 'errore px', round(ec, 1))

P = os.environ.get('POSA', 'B')
# proporzioni dell'artwork: braccia lunghe (gomito ~2,4 teste sotto la spalla, nel corpo reale ~1,4). Si allunga il
# braccio superiore senza scalare avambraccio e mano (che non ereditano la scala).
LUNGO = float(os.environ.get('BRACCIO', '1.0'))
for lato in ('Right', 'Left'):
    rig.data.bones[f'mixamorig:{lato}ForeArm'].inherit_scale = 'NONE'
    PB[f'mixamorig:{lato}Arm'].scale = (1, LUNGO, 1)
upd()
# braccio sinistro lungo il fianco in entrambe le pose (rotazioni locali, verificate a immagine)
for nome, d in (('mixamorig:LeftArm', (0.12, 0.03, -1)), ('mixamorig:LeftForeArm', (0.05, -0.08, -1)),
                ('mixamorig:RightArm', (-0.12, 0.03, -1)), ('mixamorig:RightForeArm', (-0.05, -0.08, -1))):
    upd(); b = PB[nome]; W = rig.matrix_world.to_3x3().inverted(); y = (W @ Vector(d)).normalized()
    m = b.matrix.to_3x3(); q = m.col[1].normalized().rotation_difference(y)   # minima rotazione: niente rollio inventato
    mm = (q.to_matrix() @ m).to_4x4(); mm.translation = b.head.copy(); b.matrix = mm
upd()

# POSA=ANIM: si calcolano le due pose chiave (A qui, B sotto) e poi si anima il gesto A → B (vedi fondo della sezione)
ANIM = P == 'ANIM'
if ANIM: P = 'B'
def istantanea(): upd(); return {b.name: b.matrix_basis.copy() for b in PB}
POSA_A = istantanea()

if P == 'B':
    # 2) dal busto: spalla destra un po' avanti e in alto, busto ruotato di poco verso la mano (artwork B)
    ruota('mixamorig:Spine1', 'Y', -4); ruota('mixamorig:Spine2', 'Y', -3)
    ruota('mixamorig:RightShoulder', 'Z', 4)
    upd()
    # 3) braccio (cinematica diretta, rotazione minima: nessun rollio inventato). Il risolutore IK di Blender parte
    #    dalla posa corrente e cambia il meno possibile, così il gomito restava avanti: qui il braccio superiore scende
    #    verticale lungo il fianco (gomito al fianco come in B) e l'avambraccio va in avanti, quasi orizzontale, verso
    #    il centro; la sua direzione si cerca finché il polso proiettato cade su quello di B.
    def dirigi(nome, d):
        upd(); b = PB[nome]; W = rig.matrix_world.to_3x3().inverted(); y = (W @ Vector(d)).normalized()
        m = b.matrix.to_3x3(); q = m.col[1].normalized().rotation_difference(y)
        mm = (q.to_matrix() @ m).to_4x4(); mm.translation = b.head.copy(); b.matrix = mm; upd()
    spalla = mondo('mixamorig:RightArm')
    # William 03/12: «troppo da robot» (L a 90°). Gomito staccato dal fianco e un po' avanti, avambraccio che sale
    # leggermente verso il centro: un gesto rilassato, non due segmenti ortogonali.
    BS = tuple(float(x) for x in os.environ.get('BRACCIO_SUP', '-0.22,-0.28,-1').split(','))
    dirigi('mixamorig:RightArm', BS)
    def err_fa(v):
        dirigi('mixamorig:RightForeArm', (v[0], -1, v[1]))
        w = px(mondo('mixamorig:RightHand'))
        return (w - Vector(B['polso'])).length + 300 * abs(v[1] - float(os.environ.get('SALITA', '0.3'))) + float(os.environ.get('PROFILO', '0')) * max(0, 1.2 - v[0])
    vi, ei = discesa(err_fa, [0.4, 0.0], [0.1, 0.1], 80)
    print('AVAMBRACCIO direzione', [round(x, 3) for x in vi], 'errore', round(ei, 1), 'gomito', [round(x, 3) for x in mondo('mixamorig:RightForeArm')], 'polso', [round(x, 3) for x in mondo('mixamorig:RightHand')])
    # torsione dell'avambraccio e polso partono da zero
    PB['mixamorig:RightHand'].matrix_basis = Matrix.Identity(4); upd()
    AVB_SENZA_TORSIONE = PB['mixamorig:RightForeArm'].matrix_basis.copy()   # per la posa intermedia: il palmo gira tardi
    # 4) dita a coppa (prima della misura del palmo): falangi curve sul proprio perno, dita unite, pollice aperto
    CURVA = float(os.environ.get('CURVA', '-1'))   # in questo rig la X positiva delle falangi piega le dita all'indietro
    APRI = float(os.environ.get('APRI', '-1.8'))       # dita separate a ventaglio, così si leggono tutte e cinque
    for dito, ap in (('Index', 7), ('Middle', 1), ('Ring', -6), ('Pinky', -13)):
        for k, a in ((1, 12), (2, 22), (3, 16)):
            n = f'mixamorig:RightHand{dito}{k}'
            if n in PB: ruota(n, 'X', CURVA * a); (k == 1) and ruota(n, 'Z', APRI * ap)
    upd()
    # 5) palmo in su: normale del palmo misurata; il verso giusto è quello verso cui si chiudono le dita
    def normale():
        h = mondo('mixamorig:RightHand'); i = mondo('mixamorig:RightHandIndex1'); p = mondo('mixamorig:RightHandPinky1')
        n = (i - h).cross(p - h).normalized()
        punta_dito = mondo('mixamorig:RightHandMiddle3', coda=True); base = mondo('mixamorig:RightHandMiddle1')
        dita = (punta_dito - base); palmo_c = (i + p) / 2
        # le dita curve scendono verso il lato del palmo: n va orientata come la curvatura
        curv = (punta_dito - (base + (base - h).normalized() * dita.length))
        return n if n.dot(curv) > 0 else -n
    KT = float(os.environ.get('TORSIONE_AVB', '0.4'))   # quota della supinazione sull'avambraccio; il resto sulla mano
    def torci(v, s=1):
        if s > 0: ruota('mixamorig:RightForeArm', 'Y', KT * v[0]); ruota('mixamorig:RightHand', 'Y', (1 - KT) * v[0]); ruota('mixamorig:RightHand', 'X', v[1]); ruota('mixamorig:RightHand', 'Z', v[2])
        else: ruota('mixamorig:RightHand', 'Z', -v[2]); ruota('mixamorig:RightHand', 'X', -v[1]); ruota('mixamorig:RightHand', 'Y', -(1 - KT) * v[0]); ruota('mixamorig:RightForeArm', 'Y', -KT * v[0])
        upd()
    def err_palmo(v):
        torci(v)
        # il palmo guarda in su ma inclinato verso la camera (come in B): si vedono il palmo e le dita, non il taglio
        verso = (cam.location - mondo('mixamorig:RightHand')).normalized(); obi = (Vector((0, 0, 1)) + float(os.environ.get('VERSO_CAM', '0.6')) * verso).normalized()
        n = normale(); e = (1 - n.dot(obi)) * 200
        dm = (mondo('mixamorig:RightHandMiddle1') - mondo('mixamorig:RightHand')).normalized()   # dita verso il centro e in avanti
        e += (1 - dm.dot(Vector((0.85, -0.45, 0.15)).normalized())) * 150
        e += 50 * (max(0, abs(v[0]) - 90) + max(0, abs(v[1]) - 40) + max(0, v[2] - 20) + max(0, -30 - v[2]))   # limiti del polso
        e += 0.25 * (px((mondo('mixamorig:RightHandIndex1') + mondo('mixamorig:RightHandPinky1')) / 2) - Vector(B['palmo'])).length
        torci(v, -1)
        return e
    migliore = None
    for t in range(-90, 91, 15):                 # supinazione provata a passi di 15°, poi rifinita
        e = err_palmo([t, 0, 0])
        if migliore is None or e < migliore[1]: migliore = ([t, 0, 0], e)
    vp, ep = discesa(err_palmo, migliore[0], [8, 8, 8], 40)
    torci(vp)
    print('PALMO torsione/flessione/deviazione', [round(x, 1) for x in vp], 'normale', [round(x, 2) for x in normale()])
    for n in ('Thumb1', 'Thumb2'):
        if f'mixamorig:RightHand{n}' in PB: ruota(f'mixamorig:RightHand{n}', 'Z', float(os.environ.get('POLLICE', '30')))
    PX_ = float(os.environ.get('POLLICE_X', '-50')); PY_ = float(os.environ.get('POLLICE_Y', '-25'))
    if PX_ or PY_: ruota('mixamorig:RightHandThumb1', 'X', PX_); ruota('mixamorig:RightHandThumb1', 'Y', PY_)
    upd()
    POSA_B = istantanea()
    for nome, k in (('mixamorig:RightArm', 'spalla_d'), ('mixamorig:RightHand', 'polso')):
        print('SCARTO', k, round((px(mondo(nome)) - Vector(B[k])).length, 1), 'px')
    pc = (mondo('mixamorig:RightHandIndex1') + mondo('mixamorig:RightHandPinky1')) / 2
    PALMO_C = pc.copy(); os.makedirs(uscita, exist_ok=True)
    import json
    sch = {k: [round(x) for x in px(mondo(n, c))] for k, n, c in (('spalla', 'mixamorig:RightArm', False), ('gomito', 'mixamorig:RightForeArm', False),
           ('polso', 'mixamorig:RightHand', False), ('indice', 'mixamorig:RightHandIndex3', True), ('mignolo', 'mixamorig:RightHandPinky3', True),
           ('pollice', 'mixamorig:RightHandThumb3', True))}
    json.dump(sch, open(os.path.join(uscita, 'scheletro.json'), 'w'))
    print('GOMITO_PX', [round(x) for x in px(mondo('mixamorig:RightForeArm'))], 'PALMO_PX', [round(x) for x in px((mondo('mixamorig:RightHandIndex1') + mondo('mixamorig:RightHandPinky1')) / 2)])


# ---- animazione A → B (William 03/12: «Procedi» dopo l'ok sulle pose). Metodo da posa a posa
# (motion-knowledge/knowledge/personaggio-posa-da-posa-a-posa.md): anticipazione breve, posa intermedia più vicina ad A
# (partenza lenta), il gomito guida e la mano arriva in ritardo, il palmo gira tardi, oltre-corsa e assestamento,
# dita sfasate di 1 fotogramma. 30 fps; il gesto dura ~1 s (fotogrammi 6-31), poi tenuta.
if ANIM:
    from mathutils import Quaternion
    def q(m): return m.to_quaternion().normalized()
    def est(a, b, t):
        """Da a verso b con fattore t (anche <0 o >1: anticipazione e oltre-corsa)."""
        d = a.rotation_difference(b); return (a @ Quaternion(d.axis, d.angle * t)) if d.angle > 1e-6 else a.copy()
    for b in PB: b.rotation_mode = 'QUATERNION'
    QA = {n: q(m) for n, m in POSA_A.items()}; QB = {n: q(m) for n, m in POSA_B.items()}
    QFA = q(AVB_SENZA_TORSIONE)
    def chiave(nome, f, quat):
        b = PB[nome]; quat = quat.copy()
        prev = getattr(b, '_ultimo', None)
        b.rotation_quaternion = quat; b.keyframe_insert('rotation_quaternion', frame=f)
    def linea(nome, chiavi):
        """chiavi: (fotogramma, t) da A a B, oppure (fotogramma, Quaternion) esplicito."""
        ultimo = None
        for f, t in chiavi:
            v = t if isinstance(t, Quaternion) else est(QA[nome], QB[nome], t)
            if ultimo is not None: v.make_compatible(ultimo)
            chiave(nome, f, v); ultimo = v
    # busto e spalla: piccola discesa (anticipazione), poi salgono con il braccio
    for n in ('mixamorig:Spine1', 'mixamorig:Spine2', 'mixamorig:RightShoulder'):
        linea(n, [(1, 0), (6, 0), (10, -0.35), (24, 1.04), (31, 1), (45, 1)])
    # braccio superiore: guida il gesto
    linea('mixamorig:RightArm', [(1, 0), (6, 0), (10, -0.05), (18, 0.4), (25, 1.04), (31, 1), (45, 1)])
    # avambraccio: prima si piega senza girare (posa intermedia), poi la supinazione porta il palmo in su
    A_ = QA['mixamorig:RightForeArm']
    linea('mixamorig:RightForeArm', [(1, 0), (6, 0), (10, est(A_, QFA, -0.06)), (18, est(A_, QFA, 0.45)),
                                    (22, est(A_, QFA, 0.85)), (26, 1.04), (31, 1), (45, 1)])
    # mano: segue in ritardo (trascinamento), arriva con un oltre-corsa più marcato
    linea('mixamorig:RightHand', [(1, 0), (12, 0), (20, 0.3), (27, 1.04), (32, 1), (45, 1)])
    # dita: si aprono a coppa tardi, una dopo l'altra (1 fotogramma): mignolo, anulare, medio, indice, pollice
    for k, dito in enumerate(('Pinky', 'Ring', 'Middle', 'Index', 'Thumb')):
        for i in (1, 2, 3):
            n = f'mixamorig:RightHand{dito}{i}'
            if n in PB: linea(n, [(1, 0), (20 + k, 0), (27 + k, 1.08), (32 + k, 1), (45, 1)])
    sc.frame_start, sc.frame_end = 1, 45
    # arco del polso: posizioni proiettate fotogramma per fotogramma
    import json
    arco = []
    for f in range(1, 46):
        sc.frame_set(f); upd(); arco.append([f] + [round(x, 1) for x in px(mondo('mixamorig:RightHand'))] + [round(x, 1) for x in px(mondo('mixamorig:RightForeArm'))])
    os.makedirs(uscita, exist_ok=True); json.dump(arco, open(os.path.join(uscita, 'arco.json'), 'w'))
    sc.frame_set(1)

# ---- materiali a toni piatti (Shader to RGB + rampa costante) con colore dell'artwork
def toon(nome, scuro, chiaro, soglia=0.45, emiss=None):
    m = bpy.data.materials.new(nome); m.use_nodes = True
    n = m.node_tree.nodes; l = m.node_tree.links; n.clear()
    out = n.new('ShaderNodeOutputMaterial')
    if emiss is not None:
        e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = (*emiss, 1); e.inputs[1].default_value = 1
        l.new(e.outputs[0], out.inputs[0]); return m
    d = n.new('ShaderNodeBsdfDiffuse'); s2r = n.new('ShaderNodeShaderToRGB'); r = n.new('ShaderNodeValToRGB')
    r.color_ramp.interpolation = 'CONSTANT'
    r.color_ramp.elements[0].color = (*scuro, 1); r.color_ramp.elements[1].position = soglia; r.color_ramp.elements[1].color = (*chiaro, 1)
    e = n.new('ShaderNodeEmission')
    l.new(d.outputs[0], s2r.inputs[0]); l.new(s2r.outputs[0], r.inputs[0])
    lw = n.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = 0.22
    rr = n.new('ShaderNodeValToRGB'); rr.color_ramp.elements[0].position = 0.5; rr.color_ramp.elements[1].position = 0.72
    geo = n.new('ShaderNodeNewGeometry'); sep = n.new('ShaderNodeSeparateXYZ'); ab = n.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'
    mx = n.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'; zz = n.new('ShaderNodeMath'); zz.operation = 'MULTIPLY'; zz.inputs[1].default_value = 0.8
    l.new(geo.outputs['Normal'], sep.inputs[0]); l.new(sep.outputs[0], ab.inputs[0]); l.new(sep.outputs[2], zz.inputs[0]); l.new(ab.outputs[0], mx.inputs[0]); l.new(zz.outputs[0], mx.inputs[1])
    ml = n.new('ShaderNodeMath'); ml.operation = 'MULTIPLY'; l.new(lw.outputs['Facing'], rr.inputs[0]); l.new(rr.outputs[0], ml.inputs[0]); l.new(mx.outputs[0], ml.inputs[1])
    mix = n.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'ADD'; mix.inputs['B'].default_value = (3.2, 1.05, 0.1, 1)
    l.new(ml.outputs[0], mix.inputs['Factor']); l.new(r.outputs[0], mix.inputs['A'])
    e.inputs[1].default_value = 1.0; l.new(mix.outputs['Result'], e.inputs[0]); l.new(e.outputs[0], out.inputs[0])
    return m

GIACCA = toon('giacca', (0.006, 0.006, 0.007), (0.02, 0.02, 0.022), 0.4)
CAMICIA = toon('camicia', (0.012, 0.012, 0.014), (0.045, 0.045, 0.05), 0.4)
PELLE = toon('pelle-mano', (0.03, 0.016, 0.01), (0.55, 0.26, 0.09), 0.3)     # la mano presa dalla luce del cubo
NERO = toon('volto', None, None, emiss=(0, 0, 0))                              # testa e volto: nero pieno, sempre

corpo.data.materials.clear(); corpo.data.materials.append(NERO); corpo.data.materials.append(PELLE); corpo.data.materials.append(CAMICIA)
# la pelle sotto i polsi (mani) prende il materiale della mano; tutto il resto del corpo è nero
vg = {g.name: g.index for g in corpo.vertex_groups}
for poly in corpo.data.polygons:
    pesi = [g.group for v in poly.vertices for g in corpo.data.vertices[v].groups if g.weight > 0.15]
    testa = any(corpo.vertex_groups[i].name.startswith(('mixamorig:Head', 'mixamorig:Neck')) for i in pesi)
    mani = any(corpo.vertex_groups[i].name.startswith(('mixamorig:RightHand', 'mixamorig:LeftHand')) for i in pesi)
    poly.material_index = 0 if testa else (1 if mani else 2)   # testa e collo neri, mani in luce, il resto (petto) come la camicia
# abito: giacca / camicia / cravatta riconosciute dalla texture originale (la cravatta si toglie: colletto aperto come in B)
import bmesh
tex = bpy.data.images.load(os.path.join(os.path.dirname(ABITO), 'male_elegantsuit01_diffuse.png'))
TW, TH = tex.size; px = tex.pixels[:]
def luma(u, v):
    i = (min(TH - 1, max(0, int(v * TH))) * TW + min(TW - 1, max(0, int(u * TW)))) * 4
    return 0.3 * px[i] + 0.59 * px[i + 1] + 0.11 * px[i + 2]
for ob in [o for o in bpy.data.objects if o.type == 'MESH' and o is not corpo]:
    ob.data.materials.clear(); ob.data.materials.append(GIACCA); ob.data.materials.append(CAMICIA)
    bm = bmesh.new(); bm.from_mesh(ob.data); uvl = bm.loops.layers.uv.active; via = []
    for f in bm.faces:
        u = sum(l[uvl].uv.x for l in f.loops) / len(f.loops); v = sum(l[uvl].uv.y for l in f.loops) / len(f.loops)
        if 0.355 < u < 0.418 and 0.815 < v < 0.925: via.append(f); continue
        f.material_index = 1 if luma(u, v) > 0.45 else 0
    bmesh.ops.delete(bm, geom=via, context='FACES'); bm.to_mesh(ob.data); bm.free()
    print('CRAVATTA_FACCE', len(via))

# ---- luci: contorno arancione da dietro ai due lati, luce del cubo sopra il palmo, riempimento freddo debole
kb.luce('contorno_s', 'AREA', (-1.3, 1.2, 1.9), 900, (1.0, 0.42, 0.08), bersaglio=(0, 0, 1.3), dimensione=0.8)
kb.luce('contorno_d', 'AREA', (1.3, 1.2, 1.9), 900, (1.0, 0.42, 0.08), bersaglio=(0, 0, 1.3), dimensione=0.8)
LC = kb.luce('cubo', 'POINT', (PALMO_C + Vector((0, 0, 0.1))) if P == 'B' else (0.05, -0.45, 1.32), 60, (1.0, 0.5, 0.15))   # sopra il palmo vero
if ANIM:   # la luce del cubo nasce quando il palmo arriva
    LD = bpy.data.objects['cubo'].data
    LD.shadow_soft_size = 0.03; LD.use_custom_distance = True; LD.cutoff_distance = float(os.environ.get('RAGGIO_CUBO', '0.15'))   # illumina solo mano e polsino, non tutta la giacca
    for f, e in ((1, 0), (22, 0), (30, float(os.environ.get('LUCE_CUBO', '5')))): LD.energy = e; LD.keyframe_insert('energy', frame=f)
kb.luce('riempimento', 'AREA', (0.8, -3, 2.2), 60, (0.7, 0.75, 0.85), bersaglio=(0, 0, 1.3), dimensione=3)

# ---- contorni neri (Freestyle), spessore come nel disegno
sc.render.use_freestyle = True; sc.render.line_thickness_mode = 'ABSOLUTE'; sc.render.line_thickness = 2.2
ls = sc.view_layers[0].freestyle_settings.linesets[0]
ls.select_by_visibility = True; ls.select_silhouette = ls.select_border = ls.select_crease = True
ls.linestyle = ls.linestyle or bpy.data.linestyles.new('contorno'); ls.linestyle.color = (0, 0, 0); ls.linestyle.thickness = 2.2

# bagliore arancione dei bordi, come nell'artwork
sc.use_nodes = True; nt = sc.node_tree; rl = nt.nodes['Render Layers']; co = nt.nodes['Composite']
g = nt.nodes.new('CompositorNodeGlare'); g.glare_type = 'FOG_GLOW'; g.quality = 'HIGH'; g.threshold = 0.25; g.size = 8
nt.links.new(rl.outputs['Image'], g.inputs['Image']); nt.links.new(g.outputs['Image'], co.inputs['Image'])
bpy.context.view_layer.update()
if ANIM: sc.render.filepath = os.path.join(uscita, 'gesto-'); kb.salva_e_renderizza(uscita, 'personaggio-3d-gesto', fot)
else: kb.salva_e_renderizza(uscita, 'personaggio-3d-' + P, fot or [1])
