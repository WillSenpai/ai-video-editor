# Chip AI 3D (William 07/12/2026: «scegli un'icona AI tangibile e soprattutto rendila 3D»): sostituisce il motore a linee
# di «Qui ti regalano il motore» (41,38 s) e di «il motore è gratis» (87,44 s). Il chip è il motore dell'AI.
# Blender 4.4, Cycles, film trasparente con catturaombre → PNG RGBA 800×800 a 30 fps in <uscita>/f####.png.
# Tempo locale: il chip cade e si assesta in 0,6 s; a 1,48 s (la parola «motore») la scritta AI si accende.
# Uso: blender -b -P chip-ai.py -- <cartella> [fotogrammi di prova, es. 8,20,46,60]
import bpy, sys, os, math
sys.path.insert(0, r'C:/Users/William Casotto/AI Video Editor/strumenti/blender')
import kit_blender as kb

QUI = os.path.dirname(os.path.abspath(__file__))
uscita, prova = kb.argomenti(os.path.join(QUI, 'chip'))
FPS = 30
F = lambda t: 1 + round(t * FPS)
FINE = F(2.0)
BLU = (0.02, 0.16, 1.0)          # #2f6bff (l'accento del reel) in lineare, un po' più saturo per l'emissione
sc = kb.nuova_scena(uscita, 800, 800, fps=FPS, fine=FINE, profilo='veloce')
sc.cycles.samples = 96
sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'
sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 0.4
kb.mondo_colore((0.9, 0.88, 0.85), 0.32)          # riflessi caldi come il fondo carta del reel

def emissivo(nome, colore, forza):
    m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    e = nt.nodes.new('ShaderNodeEmission'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(e.outputs[0], o.inputs[0]); e.inputs[0].default_value = (*colore, 1); e.inputs[1].default_value = forza
    return m, e

corpo_m, _ = kb.principled('corpo', (0.012, 0.012, 0.015), rough=0.38, metal=0.0, **{'Coat Weight': 0.6, 'Coat Roughness': 0.12})
coperchio_m, _ = kb.principled('coperchio', (0.32, 0.33, 0.36), rough=0.22, metal=1.0)
oro_m, _ = kb.principled('pin', (1.0, 0.74, 0.38), rough=0.24, metal=1.0)
scritta_m, scritta_e = emissivo('scritta', BLU, 1.5)
anello_m, anello_e = emissivo('anello', BLU, 1.0)

chip = bpy.data.objects.new('chip', None); sc.collection.objects.link(chip)
def figlio(ob): ob.parent = chip; return ob
H = 0.22                                            # spessore del corpo
figlio(kb.unisci('corpo', [kb.scatola(-1, 1, -1, 1, 0.04, 0.04 + H)], corpo_m, smusso=0.05))
figlio(kb.unisci('coperchio', [kb.scatola(-0.7, 0.7, -0.7, 0.7, 0.04 + H, 0.04 + H + 0.05)], coperchio_m, smusso=0.025))
# anello luminoso inciso attorno al coperchio
Z = 0.04 + H + 0.002; a, b = 0.8, 0.84
figlio(kb.unisci('anello', [kb.scatola(-b, b, -b, -a, Z - 0.004, Z), kb.scatola(-b, b, a, b, Z - 0.004, Z),
                             kb.scatola(-b, -a, -a, a, Z - 0.004, Z), kb.scatola(a, b, -a, a, Z - 0.004, Z)], anello_m))
# pin: 7 per lato, escono dal corpo e piegano verso il basso
ruota = [lambda x, y, z: (x, y, z), lambda x, y, z: (-x, -y, z), lambda x, y, z: (-y, x, z), lambda x, y, z: (y, -x, z)]
pin = []
for i in range(7):
    c, w = -0.66 + i * 0.22, 0.05
    for r in ruota:
        for v, f in (kb.scatola(0.98, 1.2, c - w, c + w, 0.1, 0.15), kb.scatola(1.15, 1.22, c - w, c + w, 0.0, 0.15)):
            v = [r(*p) for p in v]
            pin.append((v, f))
figlio(kb.unisci('pin', pin, oro_m, smusso=0.012))
# scritta AI in rilievo sul coperchio
cur = bpy.data.curves.new('ai', 'FONT'); cur.body = 'AI'
cur.font = bpy.data.fonts.load(r'C:/Windows/Fonts/seguibl.ttf'); cur.align_x = 'CENTER'; cur.align_y = 'CENTER'
cur.size = 0.78; cur.extrude = 0.018; cur.space_character = 1.05
txt = figlio(bpy.data.objects.new('AI', cur)); sc.collection.objects.link(txt)
txt.data.materials.append(scritta_m); txt.location = (0, -0.02, 0.04 + H + 0.05 + 0.018)

# catturaombre: l'ombra cade sul fondo carta del reel
pav = kb.piano('pavimento', 30, -0.001); pav.is_shadow_catcher = True
# il piano dell'ombra segue il chip mentre cade: l'ombra resta «di contatto» e non si allarga fino al bordo della tela
kb.anima(pav, 'location', [(1, 1.0 - 0.001), (F(0.4), -0.001), (F(0.5), 0.06 - 0.001), (F(0.6), -0.001)], indice=2)

# ---------------------------------------------------------------- animazione: cade, si raddrizza, si assesta; la scritta si accende su «motore»
kb.anima(chip, 'location', [(1, 1.0), (F(0.4), 0.0), (F(0.5), 0.06), (F(0.6), 0.0)], indice=2)
kb.anima(chip, 'rotation_euler', [(1, math.radians(-75)), (F(0.5), math.radians(-24)), (F(2.0), math.radians(-14))], indice=2)
kb.anima(chip, 'rotation_euler', [(1, math.radians(28)), (F(0.42), math.radians(-5)), (F(0.62), 0.0)], indice=0)
kb.anima(chip, 'scale', [(1, (0.55, 0.55, 0.55)), (F(0.4), (1, 1, 1))])
for fc in chip.animation_data.action.fcurves:
    for k in fc.keyframe_points: k.interpolation = 'BEZIER'; k.easing = 'AUTO'
fc = chip.animation_data.action.fcurves.find('location', index=2)
fc.keyframe_points[0].interpolation = 'QUAD'; fc.keyframe_points[0].easing = 'EASE_IN'          # cade accelerando
T_MOTORE = 1.48
for nodo, base in ((scritta_e, 1.5), (anello_e, 1.0)):
    kb.anima(nodo.inputs[1], 'default_value', [(1, base), (F(T_MOTORE - 0.06), base), (F(T_MOTORE + 0.03), base * 5), (F(T_MOTORE + 0.4), base * 2.4), (FINE, base * 2.4)])
blu = kb.luce('alone-blu', 'POINT', (0, -0.1, 0.9), 0, BLU, raggio=0.4)
kb.anima(blu.data, 'energy', [(1, 0), (F(T_MOTORE - 0.06), 0), (F(T_MOTORE + 0.03), 35), (F(T_MOTORE + 0.4), 12), (FINE, 12)])

# ---------------------------------------------------------------- luci e camera
kb.luce('chiave', 'AREA', (-3, -3, 5), potenza=420, colore=(1.0, 0.95, 0.88), bersaglio=(0, 0, 0), dimensione=3)
kb.luce('controluce', 'AREA', (2.5, 4, 3.5), potenza=500, colore=(0.85, 0.9, 1.0), bersaglio=(0, 0, 0), dimensione=2)
kb.luce('softbox', 'AREA', (0, -1, 6), potenza=260, colore=(1, 1, 1), bersaglio=(0, 0, 0), dimensione=5)   # riflesso morbido sul coperchio
kb.camera(pos=(0, -5.0, 4.0), bersaglio=(0, 0, 0.12), lente=62)

kb.salva_e_renderizza(uscita, 'chip-ai', prova)
