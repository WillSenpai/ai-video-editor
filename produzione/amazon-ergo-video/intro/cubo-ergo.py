# Cubo ERGO dell'intro (scena 02 «The Presentation»): materializzazione + rotazione + impatto su «regala».
# Blender 4.4, Cycles OptiX, sfondo trasparente → PNG RGBA 1000×1000 a 60 fps in intro/cubo/f####.png e cubo-ergo.blend.
# Il fotogramma 1 corrisponde a 3,60 s della voce (T0); la camera è ferma: dolly, deriva e scossa si fanno nel montaggio.
# Fasi (secondi della voce): frammenti 3,60-4,15 · struttura 4,05-4,40 · pannelli 4,30-4,70 · circuiti 4,55-4,85 ·
# scritta e sorriso 4,85-5,08 · impatto «regala» 5,14 · tenuta fino a 6,55.
# Uso: blender -b -P cubo-ergo.py -- <cartella> [fotogrammi di prova, es. 20,60,95,170]
import bpy, sys, os, math, random
sys.path.insert(0, r'C:/Users/William Casotto/AI Video Editor/strumenti/blender')
import kit_blender as kb

QUI = os.path.dirname(os.path.abspath(__file__)) if '__file__' in dir() else r'C:/Users/William Casotto/AI Video Editor/produzione/amazon-ergo-video/intro'
uscita, prova = kb.argomenti(os.path.join(QUI, 'cubo'))
FPS, T0 = 60, 3.60
F = lambda t: 1 + round((t - T0) * FPS)          # secondi della voce → fotogramma
FINE = F(6.55)
ARANCIO = (1.0, 0.22, 0.0)                         # #FF9900 dopo AgX (le emissioni forti si sbiancano: forze basse)
BIANCO = (0.89, 0.89, 0.89)                         # #F2F2F2
random.seed(20261203)

sc = kb.nuova_scena(uscita, 1000, 1000, fps=FPS, fine=FINE, profilo='veloce', look='AgX - Medium High Contrast')
sc.render.film_transparent = True; sc.cycles.film_transparent_glass = True
sc.cycles.samples = 160; sc.cycles.adaptive_threshold = 0.012; sc.cycles.seed = 7; sc.cycles.use_animated_seed = False
sc.cycles.transmission_bounces = 6; sc.cycles.max_bounces = 8
sc.render.image_settings.color_mode = 'RGBA'
sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 0.35
kb.mondo_colore((0.012, 0.012, 0.013), 1.0)   # niente HDRI al neon: i riflessi rosa uscivano dalla palette

# ---------------------------------------------------------------- materiali
def emissivo(nome, colore, forza):
    m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    e = nt.nodes.new('ShaderNodeEmission'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(e.outputs[0], o.inputs[0]); e.inputs[0].default_value = (*colore, 1); e.inputs[1].default_value = forza
    return m, e
metallo, _ = kb.principled('metallo-scuro', (0.035, 0.035, 0.04), rough=0.32, metal=1.0)
anima_m, _ = kb.principled('nucleo', (0.02, 0.02, 0.022), rough=0.45, metal=0.9)
vetro, vb = kb.principled('vetro', (0.95, 0.93, 0.9), rough=0.04, metal=0.0, **{'Transmission Weight': 1.0, 'IOR': 1.45})
pcb, _ = kb.principled('scheda', (0.012, 0.012, 0.014), rough=0.6, metal=0.2)
bordi, bordi_e = emissivo('bordi', ARANCIO, 0.0)
circ, circ_e = emissivo('circuiti', ARANCIO, 0.0)
led, led_e = emissivo('led', ARANCIO, 0.0)
scritta, scritta_e = emissivo('scritta', BIANCO, 0.0)
frag, frag_e = emissivo('frammenti', ARANCIO, 7.0)
orbita, orbita_e = emissivo('orbite', ARANCIO, 0.0)

def chiavi_emissione(nodo, chiavi):
    kb.anima(nodo.inputs[1], 'default_value', [(F(t), v) for t, v in chiavi])

# ---------------------------------------------------------------- struttura: 12 spigoli, angoli, strisce emissive
cubo = bpy.data.objects.new('cubo', None); sc.collection.objects.link(cubo)
L, S = 1.0, 0.075                                     # mezzo lato, mezzo spessore della barra
def figlio(ob): ob.parent = cubo; return ob
spigoli = []
for asse in range(3):
    for a in (-L, L):
        for b in (-L, L):
            c = [0, 0, 0]; o = [i for i in range(3) if i != asse]; c[o[0]] = a; c[o[1]] = b
            ext = [S, S, S]; ext[asse] = L - S
            v, f = kb.scatola(-ext[0], ext[0], -ext[1], ext[1], -ext[2], ext[2])
            bar = figlio(kb.unisci(f'spigolo{asse}{a:+}{b:+}', [(v, f)], metallo, smusso=0.02)); bar.location = c
            # striscia emissiva sul lato esterno della barra (verso l'esterno del cubo)
            e2 = list(ext); e2[o[0]] = 0.012; e2[o[1]] = 0.012
            sv, sf = kb.scatola(-e2[0], e2[0], -e2[1], e2[1], -e2[2] * 0.96, e2[2] * 0.96)
            st = figlio(kb.mesh(f'striscia{asse}{a:+}{b:+}', sv, sf, bordi))
            sp = list(c); sp[o[0]] = a * (1 + 0.004) + math.copysign(S, a) * 0.0; sp[o[1]] = b * 1.004
            st.location = (c[0] * 1.075 if asse != 0 else 0, c[1] * 1.075 if asse != 1 else 0, c[2] * 1.075 if asse != 2 else 0)
            spigoli.append((bar, st, asse))
angoli = []
for x in (-L, L):
    for y in (-L, L):
        for z in (-L, L):
            v, f = kb.scatola(-0.13, 0.13, -0.13, 0.13, -0.13, 0.13)
            an = figlio(kb.unisci(f'angolo{x:+}{y:+}{z:+}', [(v, f)], metallo, smusso=0.03)); an.location = (x, y, z)
            ld = figlio(kb.sfera(f'led{x:+}{y:+}{z:+}', 0.045, (x * 1.13, y * 1.13, z * 1.13), seg=16, anelli=8, mat=led))
            angoli.append((an, ld))

# ---------------------------------------------------------------- pannelli di vetro (6 facce, leggermente rientrate)
pannelli = []
for asse in range(3):
    for s in (-1, 1):
        ext = [L - S, L - S, L - S]; ext[asse] = 0.018
        v, f = kb.scatola(-ext[0], ext[0], -ext[1], ext[1], -ext[2], ext[2])
        p = figlio(kb.mesh(f'vetro{asse}{s:+}', v, f, vetro)); c = [0, 0, 0]; c[asse] = s * (L - 0.02); p.location = c
        pannelli.append((p, asse, s))

# ---------------------------------------------------------------- interno: nucleo, chip sul lato sinistro, circuiti
nv, nf = kb.scatola(-0.34, 0.34, -0.34, 0.34, -0.34, 0.34)
nucleo = figlio(kb.unisci('nucleo', [(nv, nf)], anima_m, smusso=0.04)); nucleo.location = (0.1, 0.42, -0.28)   # dietro e sotto la scritta
cv, cf = kb.scatola(-0.012, 0.012, -0.36, 0.36, -0.36, 0.36)
cuc = []
for k in (-1, 1):
    for asse in range(3):     # fessure luminose sul nucleo
        e = [0.35, 0.35, 0.35]; e[asse] = 0.008
        v, f = kb.scatola(-e[0], e[0], -e[1], e[1], -e[2], e[2]); q = figlio(kb.mesh(f'fessura{asse}{k}', v, f, circ))
        c = [0.1, 0.42, -0.28]; c[(asse + 1) % 3] += k * 0.12; q.location = c; cuc.append(q)
chipv, chipf = kb.scatola(-0.03, 0.03, -0.32, 0.32, -0.32, 0.32)
chip = figlio(kb.unisci('chip', [(chipv, chipf)], metallo, smusso=0.01)); chip.location = (-0.86, 0, 0)
schede, tracce = [], []
def scheda(nome, asse, s):
    ext = [0.86, 0.86, 0.86]; ext[asse] = 0.006
    v, f = kb.scatola(-ext[0], ext[0], -ext[1], ext[1], -ext[2], ext[2]); p = figlio(kb.mesh(nome, v, f, pcb))
    c = [0, 0, 0]; c[asse] = s * 0.9; p.location = c; schede.append(p)
    # tracce a «L» (stile Manhattan) sulla scheda: ognuna è una scatola sottile che si accende con un ritardo proprio
    o = [i for i in range(3) if i != asse]
    for n in range(26):
        a0, b0 = random.uniform(-0.8, 0.8), random.uniform(-0.8, 0.8)
        lung = random.uniform(0.15, 0.6); dir_ = random.choice((0, 1))
        e = [0.0, 0.0, 0.0]; e[asse] = 0.004; e[o[dir_]] = lung / 2; e[o[1 - dir_]] = 0.008
        v, f = kb.scatola(-e[0], e[0], -e[1], e[1], -e[2], e[2]); t = figlio(kb.mesh(f'{nome}-t{n}', v, f, circ))
        c = [0, 0, 0]; c[asse] = s * (0.9 - 0.012); c[o[0]] = max(-0.8, min(0.8, a0)); c[o[1]] = max(-0.8, min(0.8, b0)); t.location = c
        tracce.append(t)
scheda('scheda-sx', 0, -1); scheda('scheda-dietro', 1, 1); scheda('scheda-sotto', 2, -1)

# ---------------------------------------------------------------- ERGO e sorriso sulla faccia frontale (-Y)
cur = bpy.data.curves.new('ergo', 'FONT'); cur.body = 'ERGO'
cur.font = bpy.data.fonts.load(r'C:/Windows/Fonts/seguibl.ttf'); cur.align_x = 'CENTER'; cur.align_y = 'CENTER'
cur.size = 0.5; cur.extrude = 0.005; cur.space_character = 1.02
txt = figlio(bpy.data.objects.new('ERGO', cur)); sc.collection.objects.link(txt)
txt.data.materials.append(scritta); txt.location = (0, -L - 0.012, 0.07); txt.visible_glossy = False; txt.rotation_euler = (math.radians(90), 0, 0)   # sul vetro; niente riflesso doppio della scritta
# freccia del logo Amazon (William 07/12: «utilizza il logo di Amazon»): i due tracciati arancio del logo ufficiale
# (theSVG, amazon/default.svg → livelli/amazon-freccia.svg), proporzioni intatte, solo riempiti e appena estrusi.
# Si rivela da sinistra a destra con un taglio morbido nel materiale; il taglio corre con keyframe Bezier a mano:
# partenza lenta (maniglia piatta, influenza 70%) e arrivo veloce (maniglia ripida) sull'impatto di «regala» (5,14).
import addon_utils; addon_utils.enable('io_curve_svg', default_set=True)
prima = set(bpy.data.objects)
bpy.ops.import_curve.svg(filepath=os.path.join(QUI, 'livelli', 'amazon-freccia.svg'))
tracciati = [o for o in bpy.data.objects if o not in prima and o.type == 'CURVE']
xs = [p.co.x for o in tracciati for sp in o.data.splines for p in sp.bezier_points]
ys = [p.co.y for o in tracciati for sp in o.data.splines for p in sp.bezier_points]
X0, X1, Y0, Y1 = min(xs), max(xs), min(ys), max(ys); LARGO = X1 - X0
SCALA = 0.98 / LARGO                                    # larga come l'arco di prima (circa la scritta ERGO)
freccia = figlio(bpy.data.objects.new('freccia-amazon', None)); sc.collection.objects.link(freccia)
freccia.location = (0, -L - 0.03, -0.215); freccia.rotation_euler = (math.radians(90), 0, 0); freccia.scale = (SCALA,) * 3
MORBIDO = 0.05 * LARGO                                  # larghezza del bordo sfumato del taglio
m = bpy.data.materials.new('freccia-amazon'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
N = lambda t: nt.nodes.new(t)
tc, sep, prog, sub, div, mix, tr, sorriso_e, out = N('ShaderNodeTexCoord'), N('ShaderNodeSeparateXYZ'), N('ShaderNodeValue'), N('ShaderNodeMath'), N('ShaderNodeMath'), N('ShaderNodeMixShader'), N('ShaderNodeBsdfTransparent'), N('ShaderNodeEmission'), N('ShaderNodeOutputMaterial')
prog.label = 'avanzamento freccia'
sub.operation = 'SUBTRACT'; div.operation = 'DIVIDE'; div.use_clamp = True; div.inputs[1].default_value = MORBIDO
nt.links.new(tc.outputs['Object'], sep.inputs[0])
nt.links.new(prog.outputs[0], sub.inputs[0]); nt.links.new(sep.outputs[0], sub.inputs[1]); nt.links.new(sub.outputs[0], div.inputs[0])
nt.links.new(div.outputs[0], mix.inputs[0]); nt.links.new(tr.outputs[0], mix.inputs[1]); nt.links.new(sorriso_e.outputs[0], mix.inputs[2])
nt.links.new(mix.outputs[0], out.inputs[0])
sorriso_e.inputs[0].default_value = (*ARANCIO, 1); sorriso_e.inputs[1].default_value = 4.0
for o in tracciati:
    o.parent = freccia; o.location = (-(X0 + X1) / 2, -(Y0 + Y1) / 2, 0); o.rotation_euler = (0, 0, 0); o.scale = (1, 1, 1)
    o.data.dimensions = '2D'; o.data.fill_mode = 'BOTH'; o.data.extrude = 0.004 / SCALA
    o.data.materials.clear(); o.data.materials.append(m); o.visible_glossy = False
    for c in list(o.users_collection):
        if c != sc.collection: c.objects.unlink(o)
    if o.name not in sc.collection.objects: sc.collection.objects.link(o)
# keyframe del taglio: da prima della coda a oltre la punta; maniglie libere = curva di velocità del Graph Editor
A_INIZIO, A_FINE = F(4.78), F(5.14)
p0, p1 = X0 - MORBIDO, X1 + MORBIDO
kb.anima(prog.outputs[0], 'default_value', [(A_INIZIO, p0), (A_FINE, p1)])
fc = nt.animation_data.action.fcurves.find('nodes["%s"].outputs[0].default_value' % prog.name)
k0, k1 = fc.keyframe_points; d = A_FINE - A_INIZIO
for k in (k0, k1): k.interpolation = 'BEZIER'; k.handle_left_type = k.handle_right_type = 'FREE'
k0.handle_right = (A_INIZIO + 0.70 * d, p0)                      # partenza lenta: maniglia lunga e piatta
k1.handle_left = (A_FINE - 0.12 * d, p1 - 0.45 * (p1 - p0))      # arrivo veloce: maniglia corta e ripida (≈3,7× la velocità media)
k0.handle_left = (A_INIZIO - 1, p0); k1.handle_right = (A_FINE + 1, p1)

# ---------------------------------------------------------------- orbite e particelle
def toro(nome, R, r, mat, seg=128, lati=10):
    v, f = [], []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        for j in range(lati):
            b = 2 * math.pi * j / lati
            v.append(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b)))
    for i in range(seg):
        for j in range(lati):
            a = i * lati + j; b2 = ((i + 1) % seg) * lati + j; c = ((i + 1) % seg) * lati + (j + 1) % lati; d = i * lati + (j + 1) % lati
            f.append((a, b2, c, d))
    return kb.mesh(nome, v, f, mat, liscia=True)
orbite = bpy.data.objects.new('orbite', None); sc.collection.objects.link(orbite)
anelli = []
for k, (R, inc) in enumerate(((1.95, 74), (2.1, 64))):
    pv = bpy.data.objects.new(f'perno{k}', None); sc.collection.objects.link(pv); pv.parent = orbite
    pv.rotation_euler = (math.radians(inc), math.radians(12 - 24 * k), 0)
    t = toro(f'anello{k}', R, 0.011, orbita); t.parent = pv; anelli.append((pv, t))
    kb.anima(t, 'rotation_euler', [(1, 0.0), (FINE, math.radians(140 * (1 if k else -1)))], 'LINEAR', indice=2)
part = []
for n in range(34):
    pv = bpy.data.objects.new(f'orb{n}', None); sc.collection.objects.link(pv); pv.parent = orbite
    pv.rotation_euler = (math.radians(random.uniform(55, 80)), math.radians(random.uniform(-25, 25)), random.uniform(0, 6.28))
    p = kb.sfera(f'scintilla{n}', random.uniform(0.012, 0.028), (random.uniform(1.6, 2.4), 0, 0), seg=10, anelli=6, mat=frag); p.parent = pv
    vel = random.uniform(40, 110) * random.choice((1, -1))
    kb.anima(pv, 'rotation_euler', [(1, pv.rotation_euler[2]), (FINE, pv.rotation_euler[2] + math.radians(vel))], 'LINEAR', indice=2)
    kb.anima(p, 'scale', [(F(4.55), (0, 0, 0)), (F(4.9) + n % 8, (1, 1, 1))])
    part.append(p)

# ---------------------------------------------------------------- frammenti che si raccolgono sugli spigoli
frammenti = []
for n in range(110):
    asse = random.randrange(3); pos = [random.choice((-L, L)) for _ in range(3)]; pos[asse] = random.uniform(-L, L)
    d = [random.gauss(0, 1) for _ in range(3)]; nd = math.sqrt(sum(x * x for x in d)) or 1
    rr = random.uniform(2.6, 4.6); da = [pos[i] + d[i] / nd * rr for i in range(3)]
    s = random.uniform(0.018, 0.05)
    v, f = kb.scatola(-s, s, -s * 0.6, s * 0.6, -s * 1.6, s * 1.6)
    fr = figlio(kb.mesh(f'frammento{n}', v, f, frag))
    t0 = 3.60 + random.uniform(0, 0.12); t1 = random.uniform(3.98, 4.18)
    kb.anima(fr, 'location', [(F(t0), da), (F(t1), pos)])
    kb.anima(fr, 'rotation_euler', [(F(t0), [random.uniform(0, 6) for _ in range(3)]), (F(t1), (0, 0, 0))])
    kb.anima(fr, 'scale', [(F(t0), (0, 0, 0)), (F(t0) + 6, (1, 1, 1)), (F(t1), (1, 1, 1)), (F(t1) + 9, (0, 0, 0))])
    frammenti.append(fr)

# ---------------------------------------------------------------- tempi della costruzione
for i, (bar, st, asse) in enumerate(spigoli):       # la struttura: gli spigoli crescono dal centro, sfalsati
    a = 4.04 + i * 0.022; b = a + 0.2
    sca = [1, 1, 1]; sca[asse] = 0.0
    for ob in (bar, st):
        kb.anima(ob, 'scale', [(F(a), tuple(sca)), (F(b), (1, 1, 1))])
for i, (an, ld) in enumerate(angoli):
    kb.anima(an, 'scale', [(F(4.12 + i * 0.02), (0, 0, 0)), (F(4.3 + i * 0.02), (1, 1, 1))])
    kb.anima(ld, 'scale', [(F(4.12 + i * 0.02), (0, 0, 0)), (F(4.3 + i * 0.02), (1, 1, 1))])
for i, (p, asse, s) in enumerate(pannelli):        # i pannelli entrano da fuori e si posano
    a = 4.30 + i * 0.05; c = list(p.location); fuori = list(c); fuori[asse] += s * 0.9
    kb.anima(p, 'location', [(F(a), tuple(fuori)), (F(a + 0.26), tuple(c))])
    kb.anima(p, 'scale', [(F(a), (0, 0, 0)), (F(a + 0.05), (0.7, 0.7, 0.7)), (F(a + 0.26), (1, 1, 1))])
for ob in [nucleo, chip] + schede:
    kb.anima(ob, 'scale', [(F(4.18), (0, 0, 0)), (F(4.48), (1, 1, 1))])
for ob in tracce + cuc:                               # le tracce compaiono con la scheda (poi si accendono col materiale)
    kb.anima(ob, 'scale', [(F(4.30), (0, 0, 0)), (F(4.48), (1, 1, 1))])
kb.anima(txt, 'scale', [(F(4.85), (0.001, 0.001, 0.001)), (F(5.02), (1.06, 1.06, 1.06)), (F(5.10), (1, 1, 1))])

# emissioni: bordi accesi durante la struttura, circuiti dopo, picco su «regala» (5,14) che si spegne in 0,4 s
chiavi_emissione(bordi_e, [(4.02, 0), (4.22, 9), (4.5, 4), (5.10, 4), (5.16, 16), (5.55, 4.5), (6.55, 4.5)])
chiavi_emissione(led_e, [(4.15, 0), (4.35, 7), (5.10, 6), (5.16, 18), (5.55, 6)])
chiavi_emissione(circ_e, [(4.55, 0), (4.62, 4), (4.68, 1), (4.74, 5), (4.85, 3), (5.10, 3), (5.16, 9), (5.55, 3)])
chiavi_emissione(scritta_e, [(4.85, 0), (4.98, 9), (5.10, 4.2), (5.16, 9), (5.55, 4.2)])
chiavi_emissione(sorriso_e, [(4.78, 4), (5.14, 5), (5.17, 12), (5.55, 4)])   # lampo quando la punta arriva
chiavi_emissione(orbita_e, [(4.70, 0), (4.95, 4), (5.16, 12), (5.55, 3.5)])

# rotazione: gira durante la costruzione e si ferma con ERGO davanti (yaw +24°, come nell'artwork), poi respira
kb.anima(cubo, 'rotation_euler', [(1, math.radians(-150)), (F(4.6), math.radians(-30)), (F(5.08), math.radians(24)), (F(6.55), math.radians(30))], indice=2)
kb.anima(cubo, 'rotation_euler', [(1, math.radians(18)), (F(5.08), math.radians(-4)), (F(6.55), math.radians(-6))], indice=0)
kb.anima(cubo, 'location', [(F(5.08), (0, 0, 0)), (F(5.80), (0, 0, 0.05)), (F(6.55), (0, 0, 0))], indice=-1)
kb.anima(orbite, 'scale', [(F(4.6), (0.6, 0.6, 0.6)), (F(5.1), (1, 1, 1))])

# ---------------------------------------------------------------- luci e camera (ferma)
kb.luce('chiave', 'AREA', (-4, -5, 4), potenza=380, colore=(1.0, 0.86, 0.72), bersaglio=(0, 0, 0), dimensione=3)
kb.luce('controluce', 'AREA', (3, 4, 4), potenza=520, colore=(0.75, 0.82, 1.0), bersaglio=(0, 0, 0), dimensione=2)
interna = kb.luce('interna', 'POINT', (-0.3, 0.55, -0.6), potenza=0, colore=ARANCIO, raggio=0.3)   # luce dei circuiti dentro il vetro
kb.anima(interna.data, 'energy', [(F(4.55), 0), (F(4.85), 25), (F(5.10), 25), (F(5.16), 90), (F(5.55), 25)])
kb.luce('riflesso', 'AREA', (0, -6, 6), potenza=260, colore=(0.95, 0.95, 1.0), bersaglio=(0, 0, 0), dimensione=5)   # riflesso morbido sul vetro
kb.camera(pos=(0, -10.5, 3.2), bersaglio=(0, 0, 0), lente=74)

kb.salva_e_renderizza(uscita, 'cubo-ergo', prova)
