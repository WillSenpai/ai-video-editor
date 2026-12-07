# Auto in studio (Cycles): importa un modello GLB, lo riporta alla scala reale e a terra, studio con HDRI e
# pavimento scuro lucido, camera di tre quarti. Prova del modello BMW M3 Competition G80
# («BMW M3 Competition G80» by Sloftm_Carz, sketchfab.com/SLBofficial, CC BY 4.0).
# Uso: blender.exe -b -P strumenti/blender/auto_studio.py -- <uscita> [grezzo|vernice]
import bpy, sys, os, math
from mathutils import Vector
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, QUI)
import kit_blender as kb

a = sys.argv[sys.argv.index('--') + 1:]
uscita = a[0]; modo = a[1] if len(a) > 1 else 'vernice'
WS = os.path.normpath(os.path.join(QUI, '..', '..'))
GLB = os.path.join(WS, 'produzione', 'risorse', 'modelli', 'bmw-m3-g80', 'bmw_m3_competition_g80.glb')
HDR = os.path.join(WS, 'produzione', 'risorse', 'hdri', 'neon_photostudio_2k.hdr')
LUNGHEZZA = 4.79   # BMW M3 G80: 4.794 m

sc = kb.nuova_scena(uscita, 1920, 1080)
bpy.ops.import_scene.gltf(filepath=GLB)
importati = [o for o in sc.objects if o.parent is None and o.type in ('EMPTY', 'MESH')]
auto = bpy.data.objects.new('auto', None); sc.collection.objects.link(auto)
for o in importati: o.parent = auto
bpy.context.view_layer.update()
mesh = [o for o in sc.objects if o.type == 'MESH']
mn, mx = Vector((1e9,) * 3), Vector((-1e9,) * 3)
for o in mesh:
    for c in o.bound_box:
        w = o.matrix_world @ Vector(c); mn = Vector(map(min, mn, w)); mx = Vector(map(max, mx, w))
# Pacchetto in CFRP (richiesta di William, 29/11): deflettori nel paraurti anteriore, calotte degli specchietti, inserto
# del diffusore nel paraurti posteriore, spoiler posteriore. Il modello non è diviso per componenti: le parti si prendono
# per zona (unità del modello, prima della messa in scala; muso verso -Y, x da -16 a 16, z da 0 a 22,75) e per materiale.
carbonio, _ = kb.materiale_carbonio('CFRP', scala=2)   # coordinate locali delle parti in cm: trama di circa 5 mm
if os.environ.get('VERIFICA_CFRP'):   # test di copertura: il carbonio diventa rosso pieno
    carbonio, _ = kb.principled('CFRP', (1, 0, 0), 0.9)
n_ant = kb.assegna_per_zona(mesh, carbonio, lambda c: c.y < -31 and (c.z < 3.3 or (abs(c.x) > 11 and c.z < 4.5)), {'Material.012'})   # deflettori: labbro basso e alette agli angoli (non le lamelle del rene né le prese)
n_dif = kb.assegna_per_zona(mesh, carbonio, lambda c: c.y > 31 and c.z < 6.2 and abs(c.x) < 11, {'Material.012', 'Material.006'})   # inserto del diffusore con le pinne (non gli angoli del paraurti)
n_spe = kb.assegna_per_zona(mesh, carbonio, lambda c: abs(c.x) > 13.6 and -9.8 < c.y < -5.6 and 14.3 < c.z < 17.5, {'Material.014', 'Material.020'})  # calotte specchietti (nel modello argentate)
n_spo = kb.assegna_per_zona(mesh, carbonio, lambda c: c.y > 32 and c.z > 15.5, {'Material.001'})        # spoiler sul baule
print('CFRP facce: deflettori', n_ant, 'diffusore', n_dif, 'specchietti', n_spe, 'spoiler', n_spo)
s = LUNGHEZZA / max(mx.x - mn.x, mx.y - mn.y)
auto.scale = (s, s, s)
auto.location = (-(mn.x + mx.x) / 2 * s, -(mn.y + mx.y) / 2 * s, -mn.z * s)   # centrata e appoggiata a terra
print('scala', round(s, 5), 'ingombro reale', tuple(round(x * s, 2) for x in (mx - mn)))

if modo == 'vernice':
    # vernice BMW Individual «Dravit Grey» metallizzato (richiesta di William, 29/11): grigio scuro caldo con riflessi
    # bronzo-oliva, scagliette metalliche fini (Voronoi minuscolo sul solo strato colore) e trasparente lucido sopra.
    # Il modello aveva la vernice ruvida 0,87, quindi opaca.
    m = bpy.data.materials['Material.001']
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.bl_idname == 'ShaderNodeBsdfPrincipled')
    b.inputs['Base Color'].default_value = (0.105, 0.1, 0.085, 1)     # ≈ #5c5a52 in sRGB: grigio caldo
    b.inputs['Metallic'].default_value = 0.8; b.inputs['Roughness'].default_value = 0.34
    b.inputs['Coat Weight'].default_value = 1.0; b.inputs['Coat Roughness'].default_value = 0.025
    coord = nt.nodes.new('ShaderNodeTexCoord')
    sc_ = nt.nodes.new('ShaderNodeTexVoronoi'); sc_.inputs['Scale'].default_value = 1400.0   # scagliette (unità del modello)
    bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.12
    nt.links.new(coord.outputs['Object'], sc_.inputs['Vector']); nt.links.new(sc_.outputs['Distance'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])           # le scagliette stanno sotto il trasparente liscio
    # cerchi e montanti: nel modello bianchi (Material.004); neri lucidi
    m4 = bpy.data.materials['Material.004']
    b4 = next(n for n in m4.node_tree.nodes if n.bl_idname == 'ShaderNodeBsdfPrincipled')
    b4.inputs['Base Color'].default_value = (0.008, 0.008, 0.009, 1); b4.inputs['Metallic'].default_value = 0.2
    b4.inputs['Roughness'].default_value = 0.18; b4.inputs['Coat Weight'].default_value = 1.0; b4.inputs['Coat Roughness'].default_value = 0.04
    # tetto: metallico ruvido nel modello (Material.021), sotto la softbox appare grigio chiaro; sulla M3 Competition è in carbonio, nero lucido
    m24 = bpy.data.materials['Material.021']
    b24 = next(n for n in m24.node_tree.nodes if n.bl_idname == 'ShaderNodeBsdfPrincipled')
    b24.inputs['Base Color'].default_value = (0.012, 0.012, 0.014, 1); b24.inputs['Metallic'].default_value = 0.1; b24.inputs['Roughness'].default_value = 0.3
    b24.inputs['Coat Weight'].default_value = 1.0; b24.inputs['Coat Roughness'].default_value = 0.03

kb.hdri(HDR, forza=1.0, rot_z=40, sfondo_colore=(0.012, 0.012, 0.016))
pav, _ = kb.principled('pavimento', (0.02, 0.02, 0.025), 0.25)
kb.piano('pavimento', 60, 0.0, pav)
kb.luce('softbox', 'AREA', (0, 0, 6), 1500, bersaglio=(0, 0, 0), forma='RECTANGLE', dimensione=6, dimensione_y=2.5)
viste = {'anteriore': ((5.6, -5.2, 1.3), (0, 0.2, 0.65), 40), 'posteriore': ((-5.0, 5.6, 1.5), (0, 0.2, 0.6), 40),
         'specchietto': ((2.0, -1.7, 1.2), (0.99, -0.48, 0.96), 85),        # primi piani delle parti in CFRP
         'deflettori': ((1.7, -4.3, 0.5), (0.5, -2.3, 0.16), 70),
         'diffusore-spoiler': ((-1.3, 5.2, 1.0), (0, 2.3, 0.6), 50)}
for nome, (pos, mira, lente) in viste.items():
    kb.camera(pos, mira, lente=lente, nome=nome)
    if not os.environ.get('SOLO_BLEND'):
        sc.render.filepath = os.path.join(uscita, f'bmw-{modo}-{nome}'); bpy.ops.render.render(write_still=True)
sc.camera = bpy.data.objects['anteriore']
# il file si apre già con i materiali visibili: vista in Material Preview con luci e mondo della scena, dalla camera
# anteriore; anche in modalità Solid i colori corrispondono (diffuse_color = colore della vista)
colori_vista = {'Material.001': (0.36, 0.35, 0.32, 1), 'CFRP': (0.03, 0.03, 0.035, 1), 'Material.004': (0.02, 0.02, 0.02, 1), 'Material.021': (0.03, 0.03, 0.03, 1)}
for nome, c in colori_vista.items():
    if nome in bpy.data.materials: bpy.data.materials[nome].diffuse_color = c
for scr in bpy.data.screens:
    for area in scr.areas:
        if area.type != 'VIEW_3D': continue
        for sp in area.spaces:
            if sp.type != 'VIEW_3D': continue
            sp.shading.type = 'MATERIAL'; sp.shading.use_scene_world = True; sp.shading.use_scene_lights = True
            sp.region_3d.view_perspective = 'CAMERA'
            sp.overlay.show_overlays = False   # niente griglia, assi, camere e luci disegnate sopra (Shift+Alt+Z per riaccenderli)
# vista Rendered interattiva pulita: denoiser OptiX anche nell'anteprima, 64 campioni (senza, resta la grana di Cycles)
sc.cycles.use_preview_denoising = True; sc.cycles.preview_denoiser = 'OPTIX'; sc.cycles.preview_samples = 64
sc.cycles.preview_denoising_start_sample = 1
# file .blend da aprire in Blender (SOLO_BLEND=1: salva senza renderizzare)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WS, 'produzione', 'risorse', 'modelli', 'bmw-m3-g80', 'bmw-m3-studio.blend'), compress=True)
