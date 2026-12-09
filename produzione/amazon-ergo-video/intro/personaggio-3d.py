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

# ---- MODELLO=base (William 07/12): prova con «Male Body Base Mesh» di Diego.Gonzalez2 (Sketchfab, CC BY 4.0,
# credito obbligatorio). La mesh è nuda e senza rig: si allinea al corpo MPFB, si ruotano le catene delle braccia del
# rig sulla sua posa ad A e si collega allo stesso scheletro con pesi automatici. Corpo e completo MPFB si nascondono,
# così pose, camera e movimento restano identici e il confronto riguarda solo il modello.
MODELLO = os.environ.get('MODELLO', 'mpfb')
BASE = None
if MODELLO == 'base':
    from mathutils import Matrix as _M
    prima = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(QUI, 'modelli', 'male_body_base_mesh.glb'))
    nuovi = [o for o in bpy.data.objects if o not in prima]
    BASE = [o for o in nuovi if o.type == 'MESH'][0]
    mw = BASE.matrix_world.copy(); BASE.parent = None; BASE.matrix_world = mw
    for o in nuovi:
        if o is not BASE: bpy.data.objects.remove(o)
    # applica la trasformazione ai vertici, poi gira la mesh verso la camera (guardava +X, il rig guarda -Y)
    BASE.data.transform(BASE.matrix_world); BASE.matrix_world = _M.Identity(4)
    BASE.data.transform(_M.Rotation(math.radians(-90), 4, 'Z'))
    # il glb ha ogni faccia staccata (4 vertici per quad): si saldano, altrimenti pesi e suddivisione falliscono
    import bmesh as _bm
    bm = _bm.new(); bm.from_mesh(BASE.data); n0 = len(bm.verts)
    _bm.ops.remove_doubles(bm, verts=bm.verts, dist=0.01); _bm.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(BASE.data); bm.free(); print('BASE vertici', n0, '->', len(BASE.data.vertices))
    def bbox(vs): return [min(v[i] for v in vs) for i in range(3)], [max(v[i] for v in vs) for i in range(3)]
    cv = [corpo.matrix_world @ v.co for v in corpo.data.vertices]   # mesh intera (quella valutata ha le maschere dei vestiti)
    cmin, cmax = bbox(cv)
    bmin, bmax = bbox([v.co for v in BASE.data.vertices])
    k = (cmax[2] - cmin[2]) / (bmax[2] - bmin[2])
    BASE.data.transform(_M.Translation(Vector(((cmin[0] + cmax[0]) / 2, (cmin[1] + cmax[1]) / 2, cmin[2]))) @ _M.Scale(k, 4) @
                        _M.Translation(Vector((-(bmin[0] + bmax[0]) / 2, -(bmin[1] + bmax[1]) / 2, -bmin[2]))))
    print('BASE scala', round(k, 4), 'altezza', round(cmax[2] - cmin[2], 3))
    # allineamento del busto in profondità: centro del petto (fascia all'altezza delle ascelle, senza braccia)
    def petto(vs, z0, h): pts = [v for v in vs if abs(v.x) < 0.12 and abs(v.z - (z0 + 0.72 * h)) < 0.03]; return sum((v.y for v in pts), 0) / len(pts), (max(v.y for v in pts) - min(v.y for v in pts))
    yc, pc = petto(cv, cmin[2], cmax[2] - cmin[2]); yb, pb = petto([v.co for v in BASE.data.vertices], cmin[2], cmax[2] - cmin[2])
    BASE.data.transform(_M.Translation(Vector((0, yc - yb, 0))))
    print('BASE petto: spessore mpfb', round(pc, 3), 'base', round(pb, 3), 'spostamento y', round(yc - yb, 3))
    # catene delle braccia: rotazione attorno alla spalla + scala, così puntano dove sono le braccia della mesh
    vs = [v.co.copy() for v in BASE.data.vertices]
    bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT'); EB = rig.data.edit_bones
    for lato, segno in (('Right', -1), ('Left', 1)):
        sp = rig.matrix_world @ EB[f'mixamorig:{lato}Arm'].head
        braccio = [v for v in vs if segno * v.x > segno * sp.x + 0.06 and v.z > sp.z - 0.45]
        punta = max(braccio, key=lambda v: segno * v.x)            # punta del dito medio
        mezzi = [v for v in braccio if abs(segno * (v.x - sp.x) - 0.5 * segno * (punta.x - sp.x)) < 0.02]
        gom = sum(mezzi, Vector()) / len(mezzi) if mezzi else (sp + punta) / 2
        d_mesh = (punta - sp); d_rig = (rig.matrix_world @ EB[f'mixamorig:{lato}HandMiddle4'].tail if f'mixamorig:{lato}HandMiddle4' in EB else rig.matrix_world @ EB[f'mixamorig:{lato}HandMiddle3'].tail) - sp
        R = d_rig.normalized().rotation_difference(d_mesh.normalized()).to_matrix().to_4x4()
        sc_ = d_mesh.length / d_rig.length
        T = rig.matrix_world.inverted() @ _M.Translation(sp) @ R @ _M.Scale(sc_, 4) @ _M.Translation(-sp) @ rig.matrix_world
        catena = [b for b in EB if b.name.startswith((f'mixamorig:{lato}Arm', f'mixamorig:{lato}ForeArm', f'mixamorig:{lato}Hand'))]
        for b in catena:
            b.head = T @ b.head; b.tail = T @ b.tail; b.roll = b.roll   # roll ricalcolato da Blender sull'asse nuovo
        # gomito e polso della mesh: le sezioni più strette lungo il braccio (profilo del raggio)
        L = d_mesh.length; u = d_mesh.normalized(); bins = {}
        for v in braccio:
            t = (v - sp).dot(u) / L
            if 0 <= t <= 1: bins.setdefault(int(t * 40), []).append(v)
        def raggio(i): pts = bins.get(i, []); c = sum(pts, Vector()) / len(pts); return max(((p - sp) - (p - sp).dot(u) * u - ((c - sp) - (c - sp).dot(u) * u)).length for p in pts), c
        prof = {i: raggio(i) for i in bins if len(bins[i]) >= 3}
        def minimo(a, b): i = min((i for i in prof if a * 40 <= i <= b * 40), key=lambda i: prof[i][0]); return prof[i][1], i / 40
        gomito, tg = minimo(0.36, 0.56); polso, tp = minimo(0.62, 0.84)
        iw = rig.matrix_world.inverted()
        EB[f'mixamorig:{lato}Arm'].tail = iw @ gomito; EB[f'mixamorig:{lato}ForeArm'].head = iw @ gomito
        EB[f'mixamorig:{lato}ForeArm'].tail = iw @ polso
        # mano e dita: similitudine che porta polso->punta del rig su polso->punta della mesh
        h0 = rig.matrix_world @ EB[f'mixamorig:{lato}Hand'].head
        t0 = rig.matrix_world @ (EB[f'mixamorig:{lato}HandMiddle4'].tail if f'mixamorig:{lato}HandMiddle4' in EB else EB[f'mixamorig:{lato}HandMiddle3'].tail)
        Rh = (t0 - h0).normalized().rotation_difference((punta - polso).normalized()).to_matrix().to_4x4()
        Th = iw @ _M.Translation(polso) @ Rh @ _M.Scale((punta - polso).length / (t0 - h0).length, 4) @ _M.Translation(-h0) @ rig.matrix_world
        for b in catena:
            if b.name.startswith(f'mixamorig:{lato}Hand'): b.head = Th @ b.head; b.tail = Th @ b.tail
        EB[f'mixamorig:{lato}Hand'].head = iw @ polso
        print('BRACCIO', lato, 'angolo', round(math.degrees(d_rig.angle(d_mesh)), 1), 'gomito t', tg, 'polso t', tp, 'mano/rig', round((punta - polso).length / (t0 - h0).length, 3))
    bpy.ops.object.mode_set(mode='OBJECT')
    # pesi automatici (calore) sullo scheletro mixamo
    for o in bpy.context.selected_objects: o.select_set(False)
    BASE.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active = rig
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    for md in BASE.modifiers:
        if md.type == 'ARMATURE': md.use_deform_preserve_volume = True
    print('BASE gruppi', len(BASE.vertex_groups))
    for pl in BASE.data.polygons: pl.use_smooth = True
    sd = BASE.modifiers.new('morbido', 'SUBSURF'); sd.levels = sd.render_levels = 1; sd.show_viewport = False   # solo al render: i controlli usano la topologia originale
    for o in (corpo, abito) if not isinstance(abito, (list, tuple)) else [corpo] + list(abito):
        pass
    for o in bpy.data.objects:
        if o.type == 'MESH' and o is not BASE: o.hide_render = True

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

# ---- osso di torsione dell'avambraccio destro (William 07/12: «mano deformata», polso avvitato come una caramella).
# Il rig mixamo ha un solo osso per l'avambraccio: la supinazione finiva per il 60% sull'osso della mano e il polso
# si strozzava. Come nel corpo (radio e ulna) la torsione si distribuisce lungo l'avambraccio: un osso figlio nella
# metà bassa prende i pesi vicino al polso (sfumati), e la mano ruota poco rispetto a lui.
TW = 'mixamorig:RightForeArmTwist'
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
EB = rig.data.edit_bones; fa = EB['mixamorig:RightForeArm']
tb = EB.new(TW); tb.head = fa.head.lerp(fa.tail, 0.5); tb.tail = fa.tail.copy(); tb.roll = fa.roll; tb.parent = fa; tb.use_deform = True
fa_h, fa_t = rig.matrix_world @ fa.head, rig.matrix_world @ fa.tail
bpy.ops.object.mode_set(mode='POSE'); bpy.ops.object.mode_set(mode='OBJECT')
asse = fa_t - fa_h; L2 = asse.length_squared
for ob in [o for o in bpy.data.objects if o.type == 'MESH' and 'mixamorig:RightForeArm' in o.vertex_groups]:
    gfa = ob.vertex_groups['mixamorig:RightForeArm']; gtw = ob.vertex_groups.get(TW) or ob.vertex_groups.new(name=TW); n = 0
    for v in ob.data.vertices:
        w = next((g.weight for g in v.groups if g.group == gfa.index), 0.0)
        if w <= 0: continue
        t = (ob.matrix_world @ v.co - fa_h).dot(asse) / L2; s_ = min(1, max(0, (t - 0.3) / 0.6)); s_ = s_ * s_ * (3 - 2 * s_)
        if s_ > 0: gfa.add([v.index], w * (1 - s_), 'REPLACE'); gtw.add([v.index], w * s_, 'REPLACE'); n += 1
    print('TORSIONE pesi spostati', ob.name, n)
PB = rig.pose.bones; PB[TW].rotation_mode = PB['mixamorig:RightForeArm'].rotation_mode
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
    KT = float(os.environ.get('TORSIONE_AVB', '0.3'))   # supinazione: quota sull'avambraccio (vicino al gomito)
    KW = float(os.environ.get('TORSIONE_TW', '0.55'))   # quota sull'osso di torsione (metà bassa); il resto, poco, sulla mano
    def torci(v, s=1):
        if s > 0: ruota('mixamorig:RightForeArm', 'Y', KT * v[0]); ruota(TW, 'Y', KW * v[0]); ruota('mixamorig:RightHand', 'Y', (1 - KT - KW) * v[0]); ruota('mixamorig:RightHand', 'X', v[1]); ruota('mixamorig:RightHand', 'Z', v[2])
        else: ruota('mixamorig:RightHand', 'Z', -v[2]); ruota('mixamorig:RightHand', 'X', -v[1]); ruota('mixamorig:RightHand', 'Y', -(1 - KT - KW) * v[0]); ruota(TW, 'Y', -KW * v[0]); ruota('mixamorig:RightForeArm', 'Y', -KT * v[0])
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
    if os.environ.get('POSA_B_FILE'):
        # posa B messa a mano da William in Blender (salvata da salva_posa: loc, rotazione nel suo modo, scala per osso)
        import json as _json
        from mathutils import Euler
        for n, v in _json.load(open(os.environ['POSA_B_FILE'], encoding='utf-8')).items():
            if n not in PB: continue
            rot = Quaternion(v['q']) if v['mode'] == 'QUATERNION' else Euler(v['eul'], v['mode']).to_quaternion()
            PB[n].matrix_basis = Matrix.LocRotScale(Vector(v['loc']), rot, Vector(v['sc']))
        upd(); print('POSA_B da file', os.environ['POSA_B_FILE'])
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
    # William 07/12: «movimento fluido, senza sovrapporsi al corpo». Le chiavi a mano davano un intoppo (il polso
    # rallentava al fotogramma 17 e poi triplicava la velocità). Ora ogni osso segue la stessa curva continua (ease
    # in-out con piccola anticipazione e oltre-corsa, velocità zero agli estremi), con partenze sfasate (il busto
    # guida, la mano trascina, le dita chiudono per ultime). A metà tragitto il braccio si stacca in avanti (ARCO),
    # così mano e manica passano davanti alla giacca invece di attraversarla. Una chiave per fotogramma, lineari.
    def curva(t, k=float(os.environ.get('MORBIDO', '0.9'))):
        """ease in-out 'back' leggero: t in [0,1] -> [~-0.04, ~1.04], derivata zero agli estremi."""
        t = min(1.0, max(0.0, t)); c = 0.35 * k
        if t < 0.5: x = 2 * t; return 0.5 * (x * x * ((c + 1) * x - c))
        x = 2 * t - 2; return 0.5 * (x * x * ((c + 1) * x + c) + 2)
    def fase(f, a, d): return curva((f - a) / d)
    ARCO = float(os.environ.get('ARCO', '22'))      # gradi: quanto il braccio si stacca in avanti a metà gesto
    TW_FA = QFA.rotation_difference(QB['mixamorig:RightForeArm'])   # supinazione (torsione) dopo la piega
    TW_MA = QA['mixamorig:RightHand'].rotation_difference(QB['mixamorig:RightHand'])
    INIZIO = 6; DUR = int(os.environ.get('DURATA', '24'))
    def posa_al(f):
        for b in PB: b.matrix_basis = POSA_A[b.name].copy()
        for b in PB: b.rotation_mode = 'QUATERNION'
        for n in ('mixamorig:Spine1', 'mixamorig:Spine2', 'mixamorig:RightShoulder'):
            PB[n].rotation_quaternion = est(QA[n], QB[n], fase(f, INIZIO, DUR))
        PB['mixamorig:RightArm'].rotation_quaternion = est(QA['mixamorig:RightArm'], QB['mixamorig:RightArm'], fase(f, INIZIO + 1, DUR))
        upd()
        # stacco in avanti: rotazione nel mondo attorno all'asse X della spalla, a campana (zero a inizio e fine)
        tt = min(1, max(0, (f - INIZIO) / (DUR * float(os.environ.get('ARCO_DUR', '0.85'))))); tt = tt * tt * (3 - 2 * tt); campana = math.sin(math.pi * tt)   # la mano esce davanti alla giacca prima di salire; partenza e arrivo senza scatti
        if ARCO and campana > 0:
            b = PB['mixamorig:RightArm']; M = (rig.matrix_world @ b.matrix).to_3x3()
            Rw = Matrix.Rotation(math.radians(-ARCO * campana), 3, 'X')   # -X: il braccio va verso la camera (-Y)
            nuova = (Rw @ M); loc = rig.matrix_world.inverted().to_3x3() @ nuova
            mm = loc.to_4x4(); mm.translation = b.matrix.translation.copy(); b.matrix = mm; upd()
        pf = est(QA['mixamorig:RightForeArm'], QFA, fase(f, INIZIO + 1, DUR))
        tw = fase(f, INIZIO + 8, DUR - 6)
        PB['mixamorig:RightForeArm'].rotation_quaternion = pf @ Quaternion(TW_FA.axis, TW_FA.angle * tw)
        PB[TW].rotation_quaternion = est(QA[TW], QB[TW], tw)
        PB['mixamorig:RightHand'].rotation_quaternion = QA['mixamorig:RightHand'] @ Quaternion(TW_MA.axis, TW_MA.angle * fase(f, INIZIO + 6, DUR - 3))
        for k, dito in enumerate(('Pinky', 'Ring', 'Middle', 'Index', 'Thumb')):
            for i in (1, 2, 3):
                n = f'mixamorig:RightHand{dito}{i}'
                if n in PB: PB[n].rotation_quaternion = est(QA[n], QB[n], fase(f, INIZIO + 10 + k, DUR - 8))
        upd()
    precedenti = {}
    for f in range(1, 46):
        posa_al(f)
        for b in PB:
            v = b.rotation_quaternion.copy()
            if b.name in precedenti: v.make_compatible(precedenti[b.name])
            b.rotation_quaternion = v; precedenti[b.name] = v
            b.keyframe_insert('rotation_quaternion', frame=f)
    for fc in rig.animation_data.action.fcurves:
        for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
    sc.frame_start, sc.frame_end = 1, 45
    # arco del polso: posizioni proiettate fotogramma per fotogramma
    import json
    arco = []
    for f in range(1, 46):
        sc.frame_set(f); upd(); arco.append([f] + [round(x, 1) for x in px(mondo('mixamorig:RightHand'))] + [round(x, 1) for x in px(mondo('mixamorig:RightForeArm'))])
    # compenetrazione: punti di mano (pelle) e avambraccio (manica) che finiscono dentro busto/giacca
    from mathutils.bvhtree import BVHTree
    abiti = [BASE] if BASE is not None else [o for o in bpy.data.objects if o.type == 'MESH' and o is not corpo]
    def gruppo_braccio(ob, v):
        return sum(g.weight for g in v.groups if ob.vertex_groups[g.group].name.startswith(('mixamorig:RightArm', 'mixamorig:RightForeArm', 'mixamorig:RightHand')))
    compen = []; polso3d = []
    for f in range(1, 46):
        sc.frame_set(f); dg = bpy.context.evaluated_depsgraph_get(); tot = 0; prof = 0.0; polso3d.append(mondo('mixamorig:RightHand').copy())
        for ob in abiti:
            me = ob.evaluated_get(dg).to_mesh(); mw = ob.matrix_world
            braccio = [gruppo_braccio(ob, v) > 0.5 for v in ob.data.vertices]
            avamb = [sum(g.weight for g in v.groups if ob.vertex_groups[g.group].name.startswith(('mixamorig:RightForeArm', 'mixamorig:RightHand'))) > 0.5 for v in ob.data.vertices]
            vs = [mw @ v.co for v in me.vertices]
            facce = [tuple(pl.vertices) for pl in me.polygons if not any(braccio[i] for i in pl.vertices)]
            bvh = BVHTree.FromPolygons(vs, facce)
            punti = [vs[i] for i in range(len(vs)) if avamb[i]]
            mc = corpo.evaluated_get(dg).to_mesh(); cw = corpo.matrix_world
            mano = [sum(g.weight for g in v.groups if corpo.vertex_groups[g.group].name.startswith('mixamorig:RightHand')) > 0.5 for v in corpo.data.vertices]
            punti += [cw @ mc.vertices[i].co for i in range(len(mc.vertices)) if mano[i]]
            corpo.evaluated_get(dg).to_mesh_clear()
            for pt in punti:
                loc, nor, idx, d = bvh.find_nearest(pt)
                if loc is not None and d < 0.12 and (pt - loc).dot(nor) < -0.004: tot += 1; prof = max(prof, d)
            ob.evaluated_get(dg).to_mesh_clear()
        compen.append((f, tot, round(prof * 100, 1)))
    print('COMPENETRAZIONE (fotogramma, punti dentro, cm)', [c for c in compen if c[1]])
    vel = [round(((arco[i][1] - arco[i - 1][1]) ** 2 + (arco[i][2] - arco[i - 1][2]) ** 2) ** 0.5, 1) for i in range(1, len(arco))]
    print('VELOCITA_POLSO px/fot', vel)
    print('VELOCITA_POLSO_3D cm/fot', [round((polso3d[i] - polso3d[i - 1]).length * 100, 1) for i in range(1, len(polso3d))])
    os.makedirs(uscita, exist_ok=True); json.dump(arco, open(os.path.join(uscita, 'arco.json'), 'w'))
    sc.frame_set(1)

# ---- materiali a toni piatti (Shader to RGB + rampa costante) con colore dell'artwork
TOON_RIM = (3.2, 1.05, 0.1)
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
    mix = n.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'ADD'; mix.inputs['B'].default_value = (*TOON_RIM, 1)
    l.new(ml.outputs[0], mix.inputs['Factor']); l.new(r.outputs[0], mix.inputs['A'])
    e.inputs[1].default_value = 1.0; l.new(mix.outputs['Result'], e.inputs[0]); l.new(e.outputs[0], out.inputs[0])
    return m

# palette: STILE=artwork (William 07/12, riferimento dipinto) = giacca marrone scuro, colletto grigio lavanda, mano cuoio
STILE = os.environ.get('STILE', 'notte')
PAL = {'notte': dict(gs=(0.006, 0.006, 0.007), gc=(0.02, 0.02, 0.022), cs=(0.012, 0.012, 0.014), cc=(0.045, 0.045, 0.05),
                     ps=(0.03, 0.016, 0.01), pc=(0.55, 0.26, 0.09), rim=(3.2, 1.05, 0.1)),
       'artwork': dict(gs=(0.0045, 0.004, 0.0037), gc=(0.017, 0.0145, 0.013), cs=(0.035, 0.033, 0.042), cc=(0.2, 0.19, 0.23),
                       ps=(0.2, 0.09, 0.04), pc=(0.5, 0.25, 0.12), rim=(2.6, 0.9, 0.12))}[STILE]
TOON_RIM = PAL['rim']
GIACCA = toon('giacca', PAL['gs'], PAL['gc'], 0.4)
CAMICIA = toon('camicia', PAL['cs'], PAL['cc'], 0.4)
PELLE = toon('pelle-mano', PAL['ps'], PAL['pc'], 0.3)     # la mano presa dalla luce del cubo
NERO = toon('volto', None, None, emiss=(0, 0, 0))                              # testa e volto: nero pieno, sempre

corpo.data.materials.clear(); corpo.data.materials.append(NERO); corpo.data.materials.append(PELLE); corpo.data.materials.append(CAMICIA)
# la pelle sotto i polsi (mani) prende il materiale della mano; tutto il resto del corpo è nero
vg = {g.name: g.index for g in corpo.vertex_groups}
for poly in corpo.data.polygons:
    pesi = [g.group for v in poly.vertices for g in corpo.data.vertices[v].groups if g.weight > 0.15]
    testa = any(corpo.vertex_groups[i].name.startswith(('mixamorig:Head', 'mixamorig:Neck')) for i in pesi)
    mani = any(corpo.vertex_groups[i].name.startswith(('mixamorig:RightHand', 'mixamorig:LeftHand')) for i in pesi)
    poly.material_index = 0 if testa else (1 if mani else int(os.environ.get('PETTO', '0')))   # testa, collo e petto neri (la V nera sotto il colletto aperto dell'artwork B), mani in luce
# abito: giacca / camicia / cravatta riconosciute dalla texture originale (la cravatta si toglie: colletto aperto come in B)
import bmesh
tex = bpy.data.images.load(os.path.join(os.path.dirname(ABITO), 'male_elegantsuit01_diffuse.png'))
TW, TH = tex.size; px = tex.pixels[:]
def luma(u, v):
    i = (min(TH - 1, max(0, int(v * TH))) * TW + min(TW - 1, max(0, int(u * TW)))) * 4
    return 0.3 * px[i] + 0.59 * px[i + 1] + 0.11 * px[i + 2]
# William 07/12: «la cravatta non è disegnata benissimo». Prima si cancellavano le facce della cravatta e si
# sceglieva giacca/camicia faccia per faccia: bordi a scalini e contorni Freestyle sul buco. Ora nessuna faccia si
# cancella: il materiale legge la texture pixel per pixel (giacca scura / camicia chiara, passaggio morbido) e
# la zona della cravatta (riquadro UV) diventa camicia, così resta il colletto aperto dell'artwork B.
CRAV = os.environ.get('CRAVATTA', 'togli')
def abito_mat():
    m = toon('abito', PAL['gs'], PAL['gc'], 0.4)
    n = m.node_tree.nodes; l = m.node_tree.links
    r = [x for x in n if x.bl_idname == 'ShaderNodeValToRGB' and x.color_ramp.interpolation == 'CONSTANT'][0]
    s2r = [x for x in n if x.bl_idname == 'ShaderNodeShaderToRGB'][0]; add = [x for x in n if x.bl_idname == 'ShaderNodeMix'][0]
    r2 = n.new('ShaderNodeValToRGB'); r2.color_ramp.interpolation = 'CONSTANT'
    r2.color_ramp.elements[0].color = (*PAL['cs'], 1); r2.color_ramp.elements[1].position = 0.4; r2.color_ramp.elements[1].color = (*PAL['cc'], 1)
    l.new(s2r.outputs[0], r2.inputs[0])
    uv = n.new('ShaderNodeTexCoord'); im = n.new('ShaderNodeTexImage'); im.image = tex; im.interpolation = 'Linear'
    l.new(uv.outputs['UV'], im.inputs[0])
    bw = n.new('ShaderNodeRGBToBW'); l.new(im.outputs[0], bw.inputs[0])
    mr = n.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 0.40; mr.inputs['From Max'].default_value = 0.50
    l.new(bw.outputs[0], mr.inputs['Value'])
    fatt = mr.outputs['Result']
    if CRAV in ('camicia', 'togli'):   # riquadro UV della cravatta -> camicia (anche il bordo del buco)
        sep = n.new('ShaderNodeSeparateXYZ'); l.new(uv.outputs['UV'], sep.inputs[0]); box = None
        for asse, lo, hi in ((0, 0.355, 0.418), (1, 0.815, 0.925)):
            for val, op in ((lo, 'GREATER_THAN'), (hi, 'LESS_THAN')):
                c = n.new('ShaderNodeMath'); c.operation = op; c.inputs[1].default_value = val; l.new(sep.outputs[asse], c.inputs[0])
                if box is None: box = c
                else: mm = n.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'; l.new(box.outputs[0], mm.inputs[0]); l.new(c.outputs[0], mm.inputs[1]); box = mm
        mx = n.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'; l.new(fatt, mx.inputs[0]); l.new(box.outputs[0], mx.inputs[1]); fatt = mx.outputs[0]
    mix = n.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    if STILE == 'artwork':
        # sotto il colletto tutta la stoffa del completo è giacca: camicia, cravatta e maglione ora sono oggetti
        # modellati (cravatta_modello.py). Taglio netto, come nel disegno.
        zc = (rig.matrix_world @ PB['mixamorig:Neck'].head).z; soglia = zc - float(os.environ.get('COLLETTO', '0.033'))
        pos = n.new('ShaderNodeNewGeometry'); sz = n.new('ShaderNodeSeparateXYZ'); l.new(pos.outputs['Position'], sz.inputs[0])
        mz = n.new('ShaderNodeMapRange'); mz.inputs['From Min'].default_value = soglia; mz.inputs['From Max'].default_value = soglia + 0.002
        l.new(sz.outputs[2], mz.inputs['Value'])
        mul = n.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; l.new(fatt, mul.inputs[0]); l.new(mz.outputs['Result'], mul.inputs[1]); fatt = mul.outputs[0]
    l.new(fatt, mix.inputs['Factor']); l.new(r.outputs[0], mix.inputs['A']); l.new(r2.outputs[0], mix.inputs['B'])
    l.new(mix.outputs['Result'], add.inputs['A'])
    return m
ABITO_MAT = abito_mat()
if BASE is not None:
    BASE.data.materials.clear()
    for m in (NERO, PELLE, GIACCA): BASE.data.materials.append(m)
    for poly in BASE.data.polygons:
        pesi = {}
        for v in poly.vertices:
            for g in BASE.data.vertices[v].groups: n = BASE.vertex_groups[g.group].name; pesi[n] = pesi.get(n, 0) + g.weight
        def quota(pref): return sum(w for n, w in pesi.items() if n.startswith(pref)) / max(1e-6, sum(pesi.values()))
        poly.material_index = 0 if quota(('mixamorig:Head', 'mixamorig:Neck')) > 0.5 else (1 if quota(('mixamorig:RightHand', 'mixamorig:LeftHand')) > 0.5 else 2)
for ob in [o for o in bpy.data.objects if o.type == 'MESH' and o is not corpo and o is not BASE]:
    ob.data.materials.clear(); ob.data.materials.append(ABITO_MAT)
    if CRAV == 'togli':   # la cravatta è in rilievo: si toglie, sotto c'è il petto color camicia (colletto aperto come in B)
        bm = bmesh.new(); bm.from_mesh(ob.data); uvl = bm.loops.layers.uv.active
        via = [f for f in bm.faces if 0.355 < sum(l[uvl].uv.x for l in f.loops) / len(f.loops) < 0.418 and 0.815 < sum(l[uvl].uv.y for l in f.loops) / len(f.loops) < 0.925]
        for v in bm.verts: v.tag = False
        for f in via:
            for v in f.verts: v.tag = True
        if STILE == 'artwork':
            # William 07/12 (vista 3D): attorno alla cima del buco restano lembi di stoffa «camicia» frastagliati, che
            # Freestyle disegna come trattini. Sotto il colletto camicia, cravatta e maglione sono modellati: si tolgono.
            px_ = list(tex.pixels); TW_, TH_ = tex.size
            def lum(u, v):
                i = (min(TH_ - 1, max(0, int(v * TH_))) * TW_ + min(TW_ - 1, max(0, int(u * TW_)))) * 4
                return 0.2126 * px_[i] + 0.7152 * px_[i + 1] + 0.0722 * px_[i + 2]
            zn = (rig.matrix_world @ rig.data.bones['mixamorig:Neck'].head_local).z
            gia = set(via); extra = []
            for f in bm.faces:
                if f in gia: continue
                c = f.calc_center_median()
                if c.y < 0 and abs(c.x) < 0.09 and zn - 0.2 < c.z < zn - float(os.environ.get('COLLETTO', '0.033')) - 0.004:
                    u = sum(l[uvl].uv.x for l in f.loops) / len(f.loops); v = sum(l[uvl].uv.y for l in f.loops) / len(f.loops)
                    if lum(u, v) > 0.45: extra.append(f)
            print('LEMBI_CAMICIA tolti', len(extra)); via = via + extra
            for f in extra:
                for v in f.verts: v.tag = True
        bmesh.ops.delete(bm, geom=via, context='FACES'); bm.edges.index_update()
        if STILE == 'artwork':
            # William 07/12, «modellazione vera»: il buco si chiude nella mesh della giacca. Il bordo si riempie, la
            # superficie si suddivide e si distende come una membrana (bordo fermo): coincide per costruzione con la
            # stoffa intorno, eredita i pesi dai vertici di bordo e si deforma con lei. Sopra lo scollo a V è camicia,
            # sotto è maglione; la linea dello scollo è un bordo marcato per Freestyle.
            print('GIACCA chiavi di forma', bool(ob.data.shape_keys))
            bordo_e = [e for e in bm.edges if len(e.link_faces) == 1 and all(v.tag for v in e.verts)]
            # marcatura stabile (gli oggetti Python di bmesh non sono identità affidabili per i set)
            LV = bm.verts.layers.int.new('vecchio'); LF = bm.faces.layers.int.new('vecchia')
            for v in bm.verts: v[LV] = 1
            for f in bm.faces: f[LF] = 1
            nuove_f = lambda: [f for f in bm.faces if not f[LF]]
            for f in bmesh.ops.holes_fill(bm, edges=bordo_e, sides=0)['faces']: f[LF] = 0   # le op copiano i livelli dai vicini
            nuove = nuove_f()
            bmesh.ops.triangulate(bm, faces=nuove)
            nuove = nuove_f()
            interni = list({e for f in nuove for e in f.edges if all(not g[LF] for g in e.link_faces)})
            sud = bmesh.ops.subdivide_edges(bm, edges=interni, cuts=2, use_grid_fill=True)
            for el in sud['geom_inner'] + sud['geom']:
                if isinstance(el, bmesh.types.BMVert) and not any(e.is_boundary for e in el.link_edges) and all(not g[LF] for g in el.link_faces): el[LV] = 0
            nuove = nuove_f()
            bmesh.ops.beautify_fill(bm, faces=nuove, edges=list({e for f in nuove for e in f.edges if all(not g[LF] for g in e.link_faces)}))
            nuove = nuove_f()
            liberi = [v for v in bm.verts if not v[LV]]
            for _ in range(60):                                   # membrana: ogni vertice nuovo verso la media dei vicini
                pos_ = {v: sum((e.other_vert(v).co for e in v.link_edges), Vector()) / len(v.link_edges) for v in liberi if v.link_edges}
                for v, c in pos_.items(): v.co = c
            # pesi: dal vertice di bordo più vicino
            dl = bm.verts.layers.deform.active; bv = list({v for e in bordo_e for v in e.verts})
            for v in liberi:
                vv = min(bv, key=lambda b: (b.co - v.co).length_squared)
                for g, w in vv[dl].items(): v[dl][g] = w
            # materiali: 1 camicia sopra lo scollo, 2 maglione sotto
            zn_ = (rig.matrix_world @ rig.data.bones['mixamorig:Neck'].head_local).z
            xc_ = sum(v.co.x for v in bv) / len(bv)
            zt_ = zn_ - 0.032; zv_top, zv_tip, mezzo = zn_ - 0.02, zt_ - 0.04 - 0.035, 0.055
            zv = lambda x: zv_tip + min(1.0, abs(x - xc_) / mezzo) * (zv_top - zv_tip)
            for f in nuove:
                c = f.calc_center_median(); f.material_index = 1 if c.z > zv(c.x) else 2; f.smooth = True
            SCOLLO_E = [e for f in nuove for e in f.edges if len(e.link_faces) == 2 and e.link_faces[0].material_index != e.link_faces[1].material_index]
            print('BUCO chiuso: facce', len(nuove), 'vertici nuovi', len(liberi), 'bordo', len(bordo_e), 'scollo', len(SCOLLO_E), 'centro x', round(xc_, 3))
            for v in bm.verts: v.tag = False                       # niente più buco: i bordi aperti rimasti sono orli veri
        # i lati rimasti aperti dove c'era la cravatta: marcati, così Freestyle non ci disegna lo zigzag
        # si marcano tutti i bordi aperti TRANNE quelli del buco: Freestyle disegna i marcati (orlo, rever, polsini)
        # i lati lunghi del buco fanno da rever (come nell'artwork); solo quelli del nodo, in alto, restano senza linea
        zt = max((v.co.z for v in bm.verts if v.tag), default=0); NODO = float(os.environ.get('NODO', '0.14' if os.environ.get('STILE') == 'artwork' else '0.08'))   # artwork: la zona alta è coperta da camicia, cravatta e maglione modellati
        bm.edges.index_update()
        marcati = [e.index for e in bm.edges if len(e.link_faces) <= 1 and not (all(v.tag for v in e.verts) and min(v.co.z for v in e.verts) > zt - NODO)]
        if STILE == 'artwork': marcati += [e.index for e in SCOLLO_E]
        bm.to_mesh(ob.data); bm.free(); print('CRAVATTA_FACCE', len(via), 'BORDI_MARCATI', len(marcati))
        for i in marcati: ob.data.edges[i].use_freestyle_mark = True
        if STILE == 'artwork':
            ob.data.materials.append(toon('camicia_v', PAL['cs'], PAL['cc'], 0.4))   # stesso bianco del colletto, come nel riferimento
            ob.data.materials.append(toon('maglione', (0.0025, 0.0024, 0.0024), (0.008, 0.0075, 0.0075), 0.4))
    if os.environ.get('SUDDIVIDI', '0') == '1':   # bordo del colletto morbido invece che a scalini
        md = ob.modifiers.new('morbido', 'SUBSURF'); md.levels = md.render_levels = 1

# ---- il torace del corpo nudo, sotto il buco della cravatta, sporgeva davanti al maglione modellato (losanga grigia)
if STILE == 'artwork' and CRAV == 'togli' and BASE is None:
    zn = (rig.matrix_world @ rig.data.bones['mixamorig:Neck'].head_local).z
    # posizioni vere (shape key MPFB applicate, senza modificatori: stessi indici dei vertici)
    stato = [(md, md.show_viewport, md.show_render) for md in corpo.modifiers]
    for md, _, _ in stato: md.show_viewport = md.show_render = False
    bpy.context.view_layer.update(); ev = corpo.evaluated_get(bpy.context.evaluated_depsgraph_get()); me_ = ev.to_mesh()
    sel = [v.index for v in me_.vertices if (lambda c: c.y < 0 and abs(c.x) < 0.1 and zn - 0.32 < c.z < zn - 0.06)(corpo.matrix_world @ v.co)]
    ev.to_mesh_clear()
    for md, a_, b_ in stato: md.show_viewport, md.show_render = a_, b_
    g = corpo.vertex_groups.new(name='nascondi_petto'); g.add(sel, 1.0, 'REPLACE')
    mk = corpo.modifiers.new('nascondi_petto', 'MASK'); mk.vertex_group = 'nascondi_petto'; mk.invert_vertex_group = True
    print('PETTO_CORPO nascosti', len(sel))

# ---- cravatta con nodo (oggetto modellato) appoggiata sulla giacca chiusa (camicia e maglione sono facce della giacca) (William 07/12, «utilizziamo modellazione vera»)
if STILE == 'artwork' and CRAV == 'togli' and BASE is None:
    sys.path.insert(0, QUI); import cravatta_modello
    if ANIM: sc.frame_set(45)          # si misura il petto nella posa finale, quella inquadrata a lungo
    cravatta_modello.modella(rig, toon('cravatta', (0.01, 0.01, 0.012), (0.05, 0.049, 0.058), 0.4))
    if ANIM: sc.frame_set(1)

# ---- luci: contorno arancione da dietro ai due lati, luce del cubo sopra il palmo, riempimento freddo debole
kb.luce('contorno_s', 'AREA', (-1.3, 1.2, 1.9), 1500 if STILE == 'artwork' else 900, (1.0, 0.42, 0.08), bersaglio=(0, 0, 1.3), dimensione=0.8)
kb.luce('contorno_d', 'AREA', (1.3, 1.2, 1.9), 350 if STILE == 'artwork' else 900, (1.0, 0.42, 0.08), bersaglio=(0, 0, 1.3), dimensione=0.8)
LC = kb.luce('cubo', 'POINT', (PALMO_C + Vector((0, 0, 0.1))) if P == 'B' else (0.05, -0.45, 1.32), 60, (1.0, 0.5, 0.15))   # sopra il palmo vero
if ANIM:   # la luce del cubo nasce quando il palmo arriva
    LD = bpy.data.objects['cubo'].data
    LD.shadow_soft_size = 0.03; LD.use_custom_distance = True; LD.cutoff_distance = float(os.environ.get('RAGGIO_CUBO', '0.15'))   # illumina solo mano e polsino, non tutta la giacca
    for f, e in ((1, 0), (22, 0), (30, float(os.environ.get('LUCE_CUBO', '5')))): LD.energy = e; LD.keyframe_insert('energy', frame=f)
kb.luce('riempimento', 'AREA', (0.8, -3, 2.2), 60, (0.7, 0.75, 0.85), bersaglio=(0, 0, 1.3), dimensione=3)

# inquadratura del riferimento di stile (figura più grande, testa vicino al bordo): dopo le pose, che sono misurate sull'artwork B
if STILE == 'artwork':
    cam.data.lens *= float(os.environ.get('ZOOM', '1.25')); cam.data.shift_y = float(os.environ.get('SHIFT_Y', '-0.167'))
# ---- contorni neri (Freestyle), spessore come nel disegno
sc.render.use_freestyle = True; sc.render.line_thickness_mode = 'ABSOLUTE'; sc.render.line_thickness = 2.2
ls = sc.view_layers[0].freestyle_settings.linesets[0]
ls.select_by_visibility = True; ls.select_silhouette = ls.select_crease = True; ls.select_border = False
ls.linestyle = ls.linestyle or bpy.data.linestyles.new('contorno'); ls.linestyle.color = (0, 0, 0); ls.linestyle.thickness = 2.2
ls.select_by_edge_types = True; ls.select_edge_mark = True; ls.exclude_edge_mark = False   # bordi marcati (vedi cravatta)

# bagliore arancione dei bordi, come nell'artwork
sc.use_nodes = True; nt = sc.node_tree; rl = nt.nodes['Render Layers']; co = nt.nodes['Composite']
g = nt.nodes.new('CompositorNodeGlare'); g.glare_type = 'FOG_GLOW'; g.quality = 'HIGH'; g.threshold = 0.25; g.size = 8
nt.links.new(rl.outputs['Image'], g.inputs['Image']); nt.links.new(g.outputs['Image'], co.inputs['Image'])
bpy.context.view_layer.update()
if ANIM: sc.render.filepath = os.path.join(uscita, 'gesto-'); kb.salva_e_renderizza(uscita, 'personaggio-3d-gesto', fot)
else: kb.salva_e_renderizza(uscita, 'personaggio-3d-' + P, fot or [1])
