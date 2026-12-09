# TEMPLATE «Negozio Black Friday» (Blender 4.4 portatile, Cycles), creato per il reel «Tredicesima» (08/12/2026).
# Negozio buio con pavimento lucido, carrello vero (Poly Pizza), pacchi regalo che ci cadono dentro uno dopo l'altro,
# cartelli «-50%» appesi e insegne luminose dei marchi sulla parete di fondo, sfocate dalla profondità di campo
# (i marchi servono solo a far capire «negozi», non devono essere leggibili come pubblicità).
#
# Uso:
#   blender.exe -b -P negozio_black_friday.py -- <cartella_uscita> [fotogrammi_anteprima]
#   BL_PCT=50 → anteprime a metà risoluzione;  BL_PROFILO=pieno → più campioni.
#   Parametri da cambiare per riusarlo: FINE (durata), MARCHI (SVG in qualunque cartella), TESTO_CARTELLI,
#   REGALI (quanti pacchi e quando cadono), CAM_DA/CAM_A (movimento di camera), COLORE_NEON.
# Uscita: <uscita>/f0001.png ... (RGBA) e <uscita>/negozio-black-friday.blend da riaprire in Blender.
# Poi: ffmpeg -framerate 30 -i f%04d.png -c:v libvpx-vp9 -pix_fmt yuva420p -b:v 0 -crf 24 clip.webm
import bpy, os, sys, math, random
QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(QUI, '..', '..'))
import kit_blender as kb
from mathutils import Vector

RADICE = os.path.normpath(os.path.join(QUI, '..', '..', '..', '..'))
MODELLI = os.path.join(RADICE, 'produzione', 'risorse', 'modelli', 'natale-shopping')
MARCHI_DIR = os.path.join(RADICE, 'produzione', 'tredicesima-natale', 'hf', 'assets', 'marchi')
MARCHI = ['amazon', 'zalando', 'mediaworld', 'ikea', 'zara', 'euronics']
TESTO_CARTELLI = ['-50%', '-70%', '-30%', 'SALE']
FINE = 150                      # 5 s a 30 fps
COLORE_NEON = (1.0, 0.05, 0.08)
CAM_DA, CAM_A = (1.55, -2.9, 0.62), (0.55, -1.75, 0.5)
FONT = 'C:/Windows/Fonts/arialbd.ttf'
random.seed(7)

uscita, fot = kb.argomenti(os.path.join(QUI, 'render'))
sc = kb.nuova_scena(uscita, fine=FINE, esposizione=0.0, look='AgX - Punchy')
sc.render.resolution_percentage = int(os.environ.get('BL_PCT', '100'))
sc.render.image_settings.color_mode = 'RGB'
kb.mondo_colore((0.004, 0.003, 0.006), 1.0)

def emissione(nome, colore, forza):
    m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    e = nt.nodes.new('ShaderNodeEmission'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(e.outputs[0], o.inputs[0]); e.inputs[0].default_value = (*colore[:3], 1); e.inputs[1].default_value = forza
    return m

def testo(corpo, dimensione, mat, spessore=0.01):
    cu = bpy.data.curves.new('testo', 'FONT'); cu.body = corpo; cu.size = dimensione
    cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = spessore
    if os.path.exists(FONT): cu.font = bpy.data.fonts.load(FONT, check_existing=True)
    ob = bpy.data.objects.new('testo', cu); sc.collection.objects.link(ob); cu.materials.append(mat)
    return ob

def ingombro(oggetti):
    mn, mx = Vector((1e9,) * 3), Vector((-1e9,) * 3)
    for o in oggetti:
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c); mn = Vector(map(min, mn, w)); mx = Vector(map(max, mx, w))
    return mn, mx

def logo_png(svg):
    """SVG del marchio → PNG su fondo bianco (ImageMagick): l'import SVG di Blender sbaglia colori e riempimenti di
    molti loghi (gradienti, classi CSS), la texture invece è sempre identica all'originale."""
    if not os.path.exists(svg): return None
    png = svg[:-4] + '.png'
    if not os.path.exists(png):
        import subprocess
        subprocess.run(['magick', '-background', 'white', '-density', '300', svg, '-resize', '1200x600', '-flatten', png], check=False)
    return png if os.path.exists(png) else None

# ---------------------------------------------------------------- ambiente
pav_m, pav = kb.principled('pavimento', (0.015, 0.014, 0.018), rough=0.22)
kb.piano('pavimento', 40, 0, pav_m)
mur_m, _ = kb.principled('parete', (0.02, 0.018, 0.022), rough=0.6)
kb.mesh('parete', [(-12, 4.2, 0), (12, 4.2, 0), (12, 4.2, 6), (-12, 4.2, 6)], [(0, 1, 2, 3)], mur_m)
neon = emissione('neon', COLORE_NEON, 14)
for z in (0.06, 3.35):   # due strisce al neon lungo la parete: fanno il riflesso rosso sul pavimento
    kb.unisci(f'neon{z}', [kb.scatola(-12, 12, 4.12, 4.16, z, z + 0.05)], neon)
for i, x in enumerate((-3.6, 3.6)):   # due colonne di luce verticale ai lati
    kb.unisci(f'colonna{i}', [kb.scatola(x - 0.03, x + 0.03, 3.0, 3.06, 0, 3.4)], emissione(f'col{i}', (1, 0.55, 0.25), 9))

# insegne dei marchi: cassonetti bianchi luminosi sulla parete, con il logo vero davanti
bianco = emissione('cassonetto', (1, 0.96, 0.9), 2.2)
for i, nome in enumerate(MARCHI):
    svg = os.path.join(MARCHI_DIR, nome + '.svg')
    x = -3.0 + i * 1.2; z = 2.35 + (0.18 if i % 2 else 0)
    kb.unisci(f'cass-{nome}', [kb.scatola(x - 0.5, x + 0.5, 4.05, 4.12, z - 0.26, z + 0.26)], bianco)
    png = logo_png(svg)
    if not png: continue
    img = bpy.data.images.load(png); w, h = img.size
    m = bpy.data.materials.new(f'logo-{nome}'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = img
    e = nt.nodes.new('ShaderNodeEmission'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(tx.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], o.inputs[0]); e.inputs[1].default_value = 2.2
    lw = min(0.9, 0.44 * w / h); lh = lw * h / w   # il logo riempie il cassonetto mantenendo le proporzioni
    kb.mesh(f'logo-{nome}', [(x - lw / 2, 4.035, z - lh / 2), (x + lw / 2, 4.035, z - lh / 2), (x + lw / 2, 4.035, z + lh / 2), (x - lw / 2, 4.035, z + lh / 2)],
            [(0, 1, 2, 3)], m, uv=[(0, 0), (1, 0), (1, 1), (0, 1)])

# cartelli appesi «-50%»: pannelli rossi con il testo bianco, a profondità diverse
rosso_m, _ = kb.principled('cartello', (0.75, 0.01, 0.02), rough=0.35)
bianco_t = emissione('testo-cartello', (1, 1, 1), 3.5)
for i, (x, y, z, rz) in enumerate([(-1.7, 1.4, 2.05, 12), (1.9, 2.3, 2.3, -14), (-0.4, 3.2, 2.75, 4), (-2.9, 2.6, 1.7, 20)]):
    pan = kb.unisci(f'cartello{i}', [kb.scatola(-0.42, 0.42, -0.015, 0.015, -0.27, 0.27)], rosso_m, smusso=0.02)
    t = testo(TESTO_CARTELLI[i % len(TESTO_CARTELLI)], 0.3, bianco_t, 0.004)
    t.parent = pan; t.location = (0, -0.03, 0); t.rotation_euler = (math.radians(90), 0, 0)
    filo = kb.unisci(f'filo{i}', [kb.scatola(-0.003, 0.003, -0.003, 0.003, 0.27, 3.0)], kb.principled('filo', (0.1, 0.1, 0.1))[0])
    filo.parent = pan
    pan.location = (x, y, z); pan.rotation_euler = (0, 0, math.radians(rz))
    # oscillazione lenta, come appesi a un filo
    kb.anima(pan, 'rotation_euler', [(1, math.radians(rz - 3)), (FINE // 2, math.radians(rz + 3)), (FINE, math.radians(rz - 2))], 'SINE', 'EASE_IN_OUT', indice=2)

# ---------------------------------------------------------------- carrello e pacchi
carrello, mesh_c = kb.importa_auto(os.path.join(MODELLI, 'carrello-google.glb'), 0.95, rot_z=-35, nome='carrello')
bpy.context.view_layer.update()
def rossastro(o):
    for m in o.data.materials:
        b = m and m.use_nodes and next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if b:
            c = b.inputs['Base Color'].default_value
            if c[0] > 0.4 and c[1] < 0.2: return True
    return False
cesto = [o for o in mesh_c if rossastro(o)] or mesh_c
cmn, cmx = ingombro(cesto)
centro = Vector(((cmn.x + cmx.x) / 2, (cmn.y + cmx.y) / 2, cmn.z))
print('CESTO', tuple(round(v, 3) for v in cmn), tuple(round(v, 3) for v in cmx))

def importa(glb, lato, nome):
    r, m = kb.importa_auto(os.path.join(MODELLI, glb), lato, nome=nome)
    return r
# mucchi di regali per terra ai lati (decorazione, fuori fuoco)
for glb, lato, pos, rz in [('regali-safayan.glb', 1.1, (-1.55, 0.9, 0), 20), ('regali-quadrati-perez.glb', 0.9, (1.6, 1.4, 0), -30), ('regali-tubo-perez.glb', 0.7, (-0.9, 2.4, 0), 60)]:
    r = importa(glb, lato, glb[:-4]); r.location = Vector(pos) + r.location; r.rotation_euler.z = math.radians(rz)

# pacchi che cadono nel cesto, uno dopo l'altro (il carrello «si riempie» mentre la voce dice 6,5 miliardi)
modelli_pacco = ['regalo-creativetrio.glb', 'regalo-larson.glb']
REGALI = 7
lx, ly = (cmx.x - cmn.x) * 0.28, (cmx.y - cmn.y) * 0.28
for i in range(REGALI):
    p = importa(modelli_pacco[i % 2], 0.2 + 0.05 * random.random(), f'pacco{i}')
    base = p.location.copy()
    dove = Vector((centro.x + random.uniform(-lx, lx), centro.y + random.uniform(-ly, ly), cmn.z + 0.04 + 0.09 * (i // 3)))
    arrivo = 14 + i * 13; partenza = arrivo - 16
    rz0, rz1 = math.radians(random.uniform(-90, 90)), math.radians(random.uniform(-25, 25))
    kb.anima(p, 'location', [(1, base + dove + Vector((0, 0, 2.6))), (partenza, base + dove + Vector((0, 0, 2.6))), (arrivo, base + dove)], indice=-1)
    for fc in p.animation_data.action.fcurves:
        for k in fc.keyframe_points: k.interpolation = 'BOUNCE' if fc.array_index == 2 else 'QUAD'; k.easing = 'EASE_OUT'
    p.rotation_euler = (0, 0, rz0); p.keyframe_insert('rotation_euler', index=2, frame=partenza)
    p.rotation_euler = (0, 0, rz1); p.keyframe_insert('rotation_euler', index=2, frame=arrivo)
    p.hide_render = False

# ---------------------------------------------------------------- luci, camera, finitura
kb.luce('chiave', 'AREA', (-1.8, -0.6, 2.6), 260, (1, 0.86, 0.72), centro, 0.9)
kb.luce('controluce', 'AREA', (0.6, 2.8, 2.6), 600, (1, 0.15, 0.2), centro, 2.5)
kb.luce('riempimento', 'AREA', (2.2, 0.2, 1.4), 70, (0.6, 0.7, 1), centro, 0.8)
cam = kb.camera(CAM_DA, centro + Vector((0, 0, 0.1)), lente=38)
bersaglio = bpy.data.objects.new('mira', None); sc.collection.objects.link(bersaglio); bersaglio.location = centro + Vector((0, 0, 0.62))
cam.constraints.clear(); tr = cam.constraints.new('TRACK_TO'); tr.target = bersaglio; tr.track_axis = 'TRACK_NEGATIVE_Z'; tr.up_axis = 'UP_Y'
kb.anima(cam, 'location', [(1, Vector(CAM_DA)), (FINE, Vector(CAM_A))], 'SINE', 'EASE_IN_OUT')
cam.data.dof.use_dof = True; cam.data.dof.focus_object = bersaglio; cam.data.dof.aperture_fstop = 1.2; cam.data.dof.focus_distance = 2.5

# bagliore delle luci al neon (compositor: Glare «Fog Glow»)
sc.use_nodes = True; nt = sc.node_tree; nt.nodes.clear()
rl = nt.nodes.new('CompositorNodeRLayers'); gl = nt.nodes.new('CompositorNodeGlare'); co = nt.nodes.new('CompositorNodeComposite')
gl.glare_type = 'FOG_GLOW'; gl.quality = 'HIGH'; gl.threshold = 1.2; gl.size = 8
try: gl.mix = -0.55
except Exception: pass
nt.links.new(rl.outputs[0], gl.inputs[0]); nt.links.new(gl.outputs[0], co.inputs[0])

kb.salva_e_renderizza(uscita, 'negozio-black-friday', fot)
