# Ricetta: rig della palla con squash and stretch regolabile (CGDive, «ULTIMATE Ball rig», HyD7dI0J_bA), tutto da script.
# Gerarchia (root → COG → stretch-tweak → stretch top/bottom; MCH-main → MCH-counter-rotate → MCH-rotate → DEF-ball):
#   - DEF-ball è l'unico osso deformante; la palla ha un solo gruppo di vertici a peso 1;
#   - MCH-main (copia di DEF) è figlio di stretch-bottom e ha Stretch To verso stretch-top: le due maniglie
#     schiacciano e allungano la palla mantenendo il volume (Volume XZ);
#   - «rotate» (controllo libero, figlio della root, Euler) guida MCH-rotate con Copy Rotation local/local: si ruota
#     un osso NON scalato, quindi la rotazione resta uniforme anche con la palla deformata (ruotare un osso scalato
#     dà una velocità che accelera e rallenta);
#   - «rotate» resta al centro della palla con Copy Location su MCH-main, head/tail 0,5 (non su MCH-rotate: loop);
#   - stretch-tweak ruota le maniglie per scegliere l'asse dello schiacciamento; MCH-counter-rotate (quaternioni)
#     annulla quella rotazione con un driver: W = -var, X/Y/Z = var dalla rotazione di stretch-tweak (q e -q coniugato
#     sono la rotazione inversa), così la palla non gira quando si cambia l'asse.
# Animazione di prova: la palla rimbalza tre volte rotolando verso destra; schiacciamento all'impatto e allungamento in
# caduta, con l'asse dello schiacciamento inclinato nell'ultimo rimbalzo (stretch-tweak) senza far girare la palla.
# Uso: blender.exe -b -P strumenti/blender/ricette/rig_palla.py [-- <uscita> <fotogrammi separati da virgola>]
import sys, os, bpy, math
from mathutils import Vector, Quaternion
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(QUI))
import kit_blender as kb

uscita, fot = kb.argomenti(os.path.join(QUI, 'anteprime'))
R = 1.0
sc = kb.nuova_scena(uscita, 1280, 720, fine=72)
kb.mondo_colore((0.012, 0.012, 0.016))
pav, _ = kb.principled('pavimento', (0.07, 0.07, 0.08), 0.6)
kb.piano('pavimento', 200, 0.0, pav)

# ---------------------------------------------------------------- palla a spicchi (la rotazione si vede)
m1, _ = kb.principled('arancio', (0.9, 0.35, 0.06), 0.35)
m2, _ = kb.principled('avorio', (0.85, 0.82, 0.75), 0.35)
palla = kb.sfera('palla', R, (0, 0, R), seg=64, anelli=32, mat=m1)
palla.data.materials.append(m2)
for p in palla.data.polygons:
    c = p.center; lon = math.atan2(c.y, c.x); lat = math.asin(max(-1, min(1, c.z / R)))
    p.material_index = (int((lon + math.pi) / (math.pi / 4)) + int((lat + math.pi / 2) / (math.pi / 4))) % 2

# ---------------------------------------------------------------- armatura (edit bones dai dati)
arm = bpy.data.armatures.new('rig_palla'); rig = bpy.data.objects.new('rig_palla', arm)
sc.collection.objects.link(rig); bpy.context.view_layer.objects.active = rig; rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
eb = arm.edit_bones
def osso(nome, testa, coda, padre=None, deforma=False):
    b = eb.new(nome); b.head = testa; b.tail = coda; b.roll = 0.0
    if padre: b.parent = eb[padre]
    b.use_deform = deforma
    return b
C = (0, 0, R)
osso('root', (0, 0, 0), (0, -0.8 * R, 0))                       # a terra, orientata al mondo
osso('COG', C, (0, 0, R + 0.35 * R), 'root')
osso('stretch-tweak', C, (0, 0, R + 0.5 * R), 'COG')
osso('stretch-bottom', (0, 0, 0), (0, 0, -0.4 * R), 'stretch-tweak')
osso('stretch-top', (0, 0, 2 * R), (0, 0, 2.4 * R), 'stretch-tweak')
osso('MCH-main', (0, 0, 0), (0, 0, 2 * R), 'stretch-bottom')
osso('MCH-counter-rotate', C, (0, 0, R + 0.3 * R), 'MCH-main')
osso('MCH-rotate', C, (0, 0, R + 0.3 * R), 'MCH-counter-rotate')
osso('rotate', C, (0, 0, R + 0.6 * R), 'root')
osso('DEF-ball', (0, 0, 0), (0, 0, 2 * R), 'MCH-rotate', deforma=True)
bpy.ops.object.mode_set(mode='POSE')
pb = rig.pose.bones

st = pb['MCH-main'].constraints.new('STRETCH_TO'); st.target = rig; st.subtarget = 'stretch-top'   # volume XZ
cr = pb['MCH-rotate'].constraints.new('COPY_ROTATION'); cr.target = rig; cr.subtarget = 'rotate'
cr.target_space = cr.owner_space = 'LOCAL'
cl = pb['rotate'].constraints.new('COPY_LOCATION'); cl.target = rig; cl.subtarget = 'MCH-main'; cl.head_tail = 0.5

for b in pb: b.rotation_mode = 'XYZ'
pb['MCH-counter-rotate'].rotation_mode = 'QUATERNION'           # l'unico in quaternioni: lo guida il driver
pb['stretch-tweak'].rotation_mode = 'QUATERNION'
for i, (canale, espr) in enumerate([('ROT_W', '-v'), ('ROT_X', 'v'), ('ROT_Y', 'v'), ('ROT_Z', 'v')]):
    fc = pb['MCH-counter-rotate'].driver_add('rotation_quaternion', i); d = fc.driver; d.type = 'SCRIPTED'
    var = d.variables.new(); var.name = 'v'; var.type = 'TRANSFORMS'
    t = var.targets[0]; t.id = rig; t.bone_target = 'stretch-tweak'; t.transform_type = canale
    t.rotation_mode = 'QUATERNION'; t.transform_space = 'LOCAL_SPACE'
    d.expression = espr

# ---------------------------------------------------------------- pelle: un solo gruppo a peso 1
palla.parent = rig; palla.location = (0, 0, R)
palla.matrix_parent_inverse = rig.matrix_world.inverted()
g = palla.vertex_groups.new(name='DEF-ball'); g.add(range(len(palla.data.vertices)), 1.0, 'REPLACE')
mod = palla.modifiers.new('armatura', 'ARMATURE'); mod.object = rig

# ---------------------------------------------------------------- animazione di prova (72 fotogrammi)
# Asse locale di «rotate» che corrisponde alla Y del mondo (la palla rotola verso +X ruotando attorno a Y).
ass = pb['rotate'].bone.matrix_local.to_3x3().inverted() @ Vector((0, 1, 0))
k = max(range(3), key=lambda i: abs(ass[i])); segno = 1 if ass[k] > 0 else -1
def chiave(nome, attr, f, valore, indice):
    b = pb[nome]; getattr(b, attr)[indice] = valore; b.keyframe_insert(attr, index=indice, frame=f)
# rimbalzi: alto (1), impatto (13), alto (31), impatto (43), alto (57), impatto (67) e ferma
alto = [(1, 2.6), (13, 0.0), (31, 1.8), (43, 0.0), (57, 1.0), (67, 0.0), (72, 0.0)]
# il COG si muove in Y locale del bone (= Z del mondo) e in X; la posizione di posa è nello spazio dell'osso
for f, z in alto: chiave('COG', 'location', f, z, 1)
for f, x in [(1, -6.0), (72, 6.0)]: chiave('COG', 'location', f, x, 0)
dist = 12.0; giri = dist / (2 * math.pi * R)
for f, a in [(1, 0.0), (72, -segno * giri * 2 * math.pi)]: chiave('rotate', 'rotation_euler', f, a, k)
# squash/stretch: la maniglia alta scende all'impatto, sale in caduta (allungamento)
for f, y in [(1, 0.0), (10, 0.35), (13, -0.55), (16, 0.25), (22, 0.0), (40, 0.25), (43, -0.4), (46, 0.15), (51, 0.0),
             (64, 0.15), (67, -0.25), (70, 0.0)]:
    chiave('stretch-top', 'location', f, y, 1)
# asse inclinato nell'ultimo rimbalzo: stretch-tweak ruota, la palla non deve girare per questo
q0 = Quaternion((1, 0, 0, 0))
qb = pb['stretch-tweak'].bone.matrix_local.to_3x3().inverted() @ Vector((0, 1, 0))
q1 = Quaternion(qb, math.radians(-30))
for f, q in [(51, q0), (60, q1), (72, q1)]:
    pb['stretch-tweak'].rotation_quaternion = q; pb['stretch-tweak'].keyframe_insert('rotation_quaternion', frame=f)
for fc in rig.animation_data.action.fcurves:
    for kp in fc.keyframe_points:
        kp.interpolation = 'BEZIER'
        if fc.data_path.endswith('location') and fc.array_index == 0: kp.interpolation = 'LINEAR'
        if fc.data_path.endswith('rotation_euler'): kp.interpolation = 'LINEAR'
bpy.ops.object.mode_set(mode='OBJECT')

# ---------------------------------------------------------------- verifiche numeriche del meccanismo
def rot_def():
    bpy.context.view_layer.update()
    return (rig.matrix_world @ pb['DEF-ball'].matrix).to_quaternion()
# ricalcolo senza animazione: tolgo temporaneamente l'azione
azione = rig.animation_data.action; rig.animation_data.action = None
for b in pb:
    b.location = (0, 0, 0); b.rotation_euler = (0, 0, 0); b.rotation_quaternion = (1, 0, 0, 0); b.scale = (1, 1, 1)
r0 = rot_def()
pb['stretch-tweak'].rotation_quaternion = Quaternion(qb, math.radians(40)); r1 = rot_def()
print('VERIFICA counter-rotate: angolo DEF dopo tweak 40° =', round(math.degrees(r0.rotation_difference(r1).angle), 3), '° (atteso 0)')
pb['stretch-tweak'].rotation_quaternion = (1, 0, 0, 0); pb['stretch-top'].location[1] = -0.5
bpy.context.view_layer.update()
dz = (palla.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh())
zs = [ (palla.matrix_world @ v.co).z for v in dz.vertices ]; xs = [ (palla.matrix_world @ v.co).x for v in dz.vertices ]
print('VERIFICA squash: altezza', round(max(zs) - min(zs), 3), 'larghezza', round(max(xs) - min(xs), 3), '(attese < 2 e > 2)')
palla.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh_clear()
pb['stretch-top'].location[1] = 0.0
rig.animation_data.action = azione

kb.luci_tre_punti((0, 0, 1), distanza=8, altezza=5, potenza=1500, dimensione=4)
kb.camera((0, -18, 3.4), (0, 0, 1.3), lente=32)
kb.salva_e_renderizza(uscita, 'rig-palla', fot or [1, 10, 13, 16, 31, 43, 60, 67])
