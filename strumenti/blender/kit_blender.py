# Kit Blender per gli script del progetto (Blender 4.4, modalità -b). Raccoglie le funzioni già verificate in
# galleria.py e logo-liquido.py e i concetti studiati (luci, materiali, animazione). Uso in uno script:
#   import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  (o la cartella strumenti/blender)
#   import kit_blender as kb
#   sc = kb.nuova_scena(uscita, fine=90)
# Trappole note (memoria blender-portatile):
#   - Blender qui è in italiano: i nodi predefiniti hanno nomi tradotti («Generico BSDF»), si ricreano sempre da zero;
#   - in -b gli operatori bpy.ops.mesh.primitive_* non creano nulla: le mesh si costruiscono dai dati;
#   - l'import SVG aggiunge un materiale proprio; lo smusso delle curve cresce verso l'esterno (offset negativo).
import bpy, os, math

# ---------------------------------------------------------------- scena e render
def nuova_scena(uscita, larghezza=1080, altezza=1920, fps=30, fine=1, profilo=None, esposizione=0.0, look='AgX - Medium High Contrast'):
    """Scena vuota con Cycles su GPU (OptiX > CUDA > HIP), profilo di render, PNG in <uscita>/f####.png."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for tipo in ('OPTIX', 'CUDA', 'HIP'):
        try:
            prefs.compute_device_type = tipo; prefs.get_devices()
            if any(d.type == tipo for d in prefs.devices):
                for d in prefs.devices: d.use = True
                sc.cycles.device = 'GPU'; break
        except Exception:
            pass
    profilo = profilo or os.environ.get('BL_PROFILO', 'veloce')
    if profilo == 'veloce':   # misurato 28/11: 4,5 volte più rapido del pieno, immagine praticamente uguale
        sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = 0.03; sc.cycles.samples = 64
        sc.cycles.max_bounces = 4; sc.cycles.glossy_bounces = 3; sc.cycles.diffuse_bounces = 2; sc.cycles.transmission_bounces = 2
        sc.cycles.caustics_reflective = sc.cycles.caustics_refractive = False
        sc.render.use_persistent_data = True
    else:
        sc.cycles.samples = 160; sc.cycles.max_bounces = 8
    sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPTIX'; sc.cycles.denoising_use_gpu = True
    sc.render.resolution_x, sc.render.resolution_y = larghezza, altezza
    sc.render.fps = fps
    sc.frame_start, sc.frame_end = 1, fine
    sc.render.image_settings.file_format = 'PNG'
    sc.render.filepath = os.path.join(uscita, 'f')
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = look
    sc.view_settings.exposure = esposizione
    return sc

def mondo_colore(colore=(0.002, 0.002, 0.0025), forza=1.0):
    """Mondo a colore pieno (nodi ricreati: il colore base vale anche se i nodi non vengono letti)."""
    sc = bpy.context.scene
    w = bpy.data.worlds.new('mondo'); sc.world = w; w.use_nodes = True; w.color = colore[:3]
    nt = w.node_tree; nt.nodes.clear()
    bg = nt.nodes.new('ShaderNodeBackground'); out = nt.nodes.new('ShaderNodeOutputWorld'); out.is_active_output = True
    nt.links.new(bg.outputs[0], out.inputs['Surface'])
    bg.inputs[0].default_value = (*colore[:3], 1); bg.inputs[1].default_value = forza
    return w, bg

def salva_e_renderizza(uscita, nome, fotogrammi=None):
    """Salva <uscita>/<nome>.blend (da aprire in Blender) e renderizza: fotogrammi singoli come anteprime, o l'animazione."""
    os.makedirs(uscita, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(uscita, nome + '.blend'), compress=True)
    sc = bpy.context.scene
    if fotogrammi:
        for f in fotogrammi:
            sc.frame_set(f); sc.render.filepath = os.path.join(uscita, f'{nome}-{f:04d}'); bpy.ops.render.render(write_still=True)
    else:
        bpy.ops.render.render(animation=True)

def argomenti(predefinita):
    """[cartella_uscita, fotogrammi] dopo '--' sulla riga di comando."""
    import sys
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    uscita = a[0] if a else predefinita
    fot = [int(x) for x in a[1].split(',')] if len(a) > 1 else None
    return uscita, fot

# ---------------------------------------------------------------- geometria
def mesh(nome, vert, facce, mat=None, uv=None, liscia=False):
    """Mesh dai dati (in -b gli operatori primitive non creano nulla). uv: una coppia per vertice."""
    me = bpy.data.meshes.new(nome); me.from_pydata(vert, [], facce)
    if uv:
        lay = me.uv_layers.new()
        for p in me.polygons:
            for li, vi in zip(p.loop_indices, p.vertices): lay.data[li].uv = uv[vi]
    if liscia:
        for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(ob)
    if mat: me.materials.append(mat)
    return ob

def scatola(x0, x1, y0, y1, z0, z1):
    v = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return v, f

def unisci(nome, scatole, mat=None, smusso=0.0):
    vert, facce = [], []
    for v, f in scatole:
        o = len(vert); vert += v; facce += [tuple(i + o for i in q) for q in f]
    ob = mesh(nome, vert, facce, mat)
    if smusso:
        b = ob.modifiers.new('smusso', 'BEVEL'); b.width = smusso; b.segments = 3; b.limit_method = 'ANGLE'
    return ob

def piano(nome, lato=20.0, z=0.0, mat=None, uv_ripeti=1.0):
    h = lato / 2
    return mesh(nome, [(-h, -h, z), (h, -h, z), (h, h, z), (-h, h, z)], [(0, 1, 2, 3)], mat,
                uv=[(0, 0), (uv_ripeti, 0), (uv_ripeti, uv_ripeti), (0, uv_ripeti)])

def sfera(nome, raggio=1.0, centro=(0, 0, 0), seg=64, anelli=32, mat=None):
    """Sfera UV dai dati, con coordinate UV e ombreggiatura liscia."""
    vert, uv, facce = [], [], []
    for j in range(anelli + 1):
        th = math.pi * j / anelli
        for i in range(seg + 1):
            ph = 2 * math.pi * i / seg
            vert.append((raggio * math.sin(th) * math.cos(ph), raggio * math.sin(th) * math.sin(ph), raggio * math.cos(th)))
            uv.append((i / seg, 1 - j / anelli))
    for j in range(anelli):
        for i in range(seg):
            a = j * (seg + 1) + i; b = a + seg + 1
            facce.append((a, b, b + 1, a + 1))
    ob = mesh(nome, vert, facce, mat, uv=uv, liscia=True)
    ob.location = centro   # origine al centro: coordinate «Object» delle texture e rotazioni attorno alla sfera
    return ob

# ---------------------------------------------------------------- materiali
def principled(nome, colore=(0.5, 0.5, 0.5), rough=0.5, metal=0.0, **extra):
    """Materiale Principled con nodi ricreati (nomi tradotti in italiano). extra: altri ingressi per nome inglese."""
    m = bpy.data.materials.new(nome); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    b = nt.nodes.new('ShaderNodeBsdfPrincipled'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(b.outputs[0], o.inputs[0])
    b.inputs['Base Color'].default_value = (*colore[:3], 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    for k, v in extra.items(): b.inputs[k].default_value = v
    return m, b

def materiale_pbr(nome, mappe, scala=1.0, normale=1.0, displacement=0.0, rough=None, metal=0.0, coordinate='UV'):
    """Materiale PBR da mappe (3DXMentor, lezioni 67-73). mappe: dict con chiavi tra 'colore' (albedo/diffuse),
    'ruvidita' (roughness; una mappa «gloss» va invertita), 'metallo', 'normale' (versione OpenGL «nor_gl» per Blender),
    'altezza' (displacement/height). Le mappe dati (ruvidità, metallo, normale, altezza) sono Non-Color: solo il colore è
    sRGB. La normale passa dal nodo Normal Map (forza 1 = come la mappa); il displacement sposta davvero la geometria
    solo in Cycles, con «Displacement and Bump» e una mesh suddivisa (vedi suddividi). scala: ripetizioni della texture
    (Mapping, Ctrl+T di Node Wrangler). coordinate: 'UV' | 'Generated' | 'Object'."""
    m = bpy.data.materials.new(nome); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    b = nt.nodes.new('ShaderNodeBsdfPrincipled'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(b.outputs[0], o.inputs['Surface'])
    coord = nt.nodes.new('ShaderNodeTexCoord'); mapp = nt.nodes.new('ShaderNodeMapping')
    nt.links.new(coord.outputs[coordinate], mapp.inputs['Vector'])
    mapp.inputs['Scale'].default_value = (scala, scala, scala)
    def img(chiave, dati):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(mappe[chiave], check_existing=True)
        if dati: t.image.colorspace_settings.name = 'Non-Color'
        nt.links.new(mapp.outputs[0], t.inputs['Vector'])
        return t
    if 'colore' in mappe: nt.links.new(img('colore', False).outputs['Color'], b.inputs['Base Color'])
    if 'ruvidita' in mappe: nt.links.new(img('ruvidita', True).outputs['Color'], b.inputs['Roughness'])
    elif rough is not None: b.inputs['Roughness'].default_value = rough
    if 'metallo' in mappe: nt.links.new(img('metallo', True).outputs['Color'], b.inputs['Metallic'])
    else: b.inputs['Metallic'].default_value = metal
    if 'normale' in mappe:
        nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = normale
        nt.links.new(img('normale', True).outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs[0], b.inputs['Normal'])
    if 'altezza' in mappe and displacement > 0:
        dp = nt.nodes.new('ShaderNodeDisplacement'); dp.inputs['Scale'].default_value = displacement; dp.inputs['Midlevel'].default_value = 0.5
        nt.links.new(img('altezza', True).outputs['Color'], dp.inputs['Height']); nt.links.new(dp.outputs[0], o.inputs['Displacement'])
        m.displacement_method = 'BOTH'   # «Displacement and Bump»: geometria vera + dettaglio fine
    return m, b

def mappe_cartella(cartella):
    """Riconosce le mappe di un set Poly Haven / ambientCG dai suffissi (_diff, _rough, _nor_gl, _disp, _metal…)."""
    ch = {'colore': ('_diff', '_albedo', '_basecolor', '_color'), 'ruvidita': ('_rough',), 'metallo': ('_metal',),
          'normale': ('_nor_gl', '_normalgl', '_normal'), 'altezza': ('_disp', '_height', '_displacement')}
    out = {}
    for f in sorted(os.listdir(cartella)):
        low = f.lower()
        for k, suff in ch.items():
            if k not in out and any(s in low for s in suff): out[k] = os.path.join(cartella, f)
    return out

def materiale_procedurale(nome, tipo='NOISE', scala=5.0, colori=((0.02, 0.02, 0.03), (0.9, 0.5, 0.2)), rough=0.4, metal=0.0,
                          dettaglio=4.0, distorsione=0.0, rilievo=0.0, coordinate='Object'):
    """Texture procedurale (nessuna immagine: lezioni 75-78) → ColorRamp tra due colori → Base Color (e Bump se rilievo>0).
    tipo: NOISE | WAVE | CHECKER | GRADIENT | MAGIC | WHITE_NOISE | VORONOI. Coordinate 'Object': il disegno non si
    deforma con la scala dell'oggetto (meglio di 'Generated' per oggetti animati)."""
    m, b = principled(nome, rough=rough, metal=metal)
    nt = m.node_tree
    coord = nt.nodes.new('ShaderNodeTexCoord')
    classi = {'NOISE': 'ShaderNodeTexNoise', 'WAVE': 'ShaderNodeTexWave', 'CHECKER': 'ShaderNodeTexChecker', 'GRADIENT': 'ShaderNodeTexGradient',
              'MAGIC': 'ShaderNodeTexMagic', 'WHITE_NOISE': 'ShaderNodeTexWhiteNoise', 'VORONOI': 'ShaderNodeTexVoronoi'}
    t = nt.nodes.new(classi[tipo])
    nt.links.new(coord.outputs[coordinate], t.inputs['Vector'])
    if 'Scale' in t.inputs: t.inputs['Scale'].default_value = scala
    if 'Detail' in t.inputs: t.inputs['Detail'].default_value = dettaglio
    if 'Distortion' in t.inputs and distorsione: t.inputs['Distortion'].default_value = distorsione   # a 0 cancella Magic
    uscita = t.outputs['Fac'] if 'Fac' in t.outputs else t.outputs['Distance'] if 'Distance' in t.outputs else t.outputs['Value'] if 'Value' in t.outputs else t.outputs[0]
    rampa = nt.nodes.new('ShaderNodeValToRGB')
    rampa.color_ramp.elements[0].color = (*colori[0], 1); rampa.color_ramp.elements[1].color = (*colori[1], 1)
    nt.links.new(uscita, rampa.inputs['Fac']); nt.links.new(rampa.outputs['Color'], b.inputs['Base Color'])
    if tipo == 'MAGIC':   # il Fac di Magic varia poco: il suo valore sono i colori psichedelici, si usa l'uscita Color
        t.turbulence_depth = max(2, int(dettaglio))
        nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    if rilievo > 0:
        bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = rilievo
        nt.links.new(uscita, bump.inputs['Height']); nt.links.new(bump.outputs[0], b.inputs['Normal'])
    return m, t

def materiale_carbonio(nome='carbonio', scala=30.0, coordinate='Object'):
    """Fibra di carbonio (CFRP) procedurale: trama twill (scacchiera ruotata di 45°) di due neri con ruvidità diverse,
    leggero rilievo della trama e trasparente lucido sopra. scala = quadretti per unità dell'oggetto (regolarla sulla
    dimensione reale: trama di circa 4-6 mm)."""
    m, b = principled(nome, (0.02, 0.02, 0.022), 0.3, 0.3)
    nt = m.node_tree
    coord = nt.nodes.new('ShaderNodeTexCoord'); mapp = nt.nodes.new('ShaderNodeMapping')
    mapp.inputs['Rotation'].default_value = (0, 0, math.radians(45))
    nt.links.new(coord.outputs[coordinate], mapp.inputs['Vector'])
    ch = nt.nodes.new('ShaderNodeTexChecker'); ch.inputs['Scale'].default_value = scala
    ch.inputs['Color1'].default_value = (0.006, 0.006, 0.007, 1); ch.inputs['Color2'].default_value = (0.03, 0.03, 0.033, 1)
    nt.links.new(mapp.outputs[0], ch.inputs['Vector']); nt.links.new(ch.outputs['Color'], b.inputs['Base Color'])
    r = nt.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = 0.22; r.inputs['To Max'].default_value = 0.42
    nt.links.new(ch.outputs['Fac'], r.inputs['Value']); nt.links.new(r.outputs['Result'], b.inputs['Roughness'])
    bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.08
    nt.links.new(ch.outputs['Fac'], bump.inputs['Height']); nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    b.inputs['Coat Weight'].default_value = 1.0; b.inputs['Coat Roughness'].default_value = 0.02
    return m, b

def assegna_per_zona(oggetti, materiale, prova, solo_materiali=None):
    """Assegna `materiale` alle facce il cui centro (coordinate del mondo) soddisfa prova(c) e, se dato, il cui
    materiale attuale è tra solo_materiali. Serve quando un modello importato non è diviso per componenti."""
    n = 0
    for o in oggetti:
        if o.type != 'MESH' or not o.data.materials: continue
        mw = o.matrix_world; idx = None
        for p in o.data.polygons:
            vecchio = o.data.materials[p.material_index]
            if solo_materiali and (not vecchio or vecchio.name not in solo_materiali): continue
            if prova(mw @ p.center):
                if idx is None:
                    if materiale.name not in o.data.materials: o.data.materials.append(materiale)
                    idx = list(o.data.materials).index(materiale)
                p.material_index = idx; n += 1
    return n

def suddividi(oggetto, livelli=6, semplice=True):
    """Modificatore Subdivision (semplice = non arrotonda la forma): la geometria fitta serve al displacement."""
    s = oggetto.modifiers.new('suddivisione', 'SUBSURF'); s.subdivision_type = 'SIMPLE' if semplice else 'CATMULL_CLARK'
    s.levels = s.render_levels = livelli
    return s

# ---------------------------------------------------------------- luci (3DXMentor, lezioni 54-63)
def punta(oggetto, bersaglio):
    """Orienta un oggetto (luce, camera) verso un punto: vincolo Track To (-Z verso il bersaglio)."""
    vuoto = bpy.data.objects.new(oggetto.name + ' · mira', None); bpy.context.scene.collection.objects.link(vuoto)
    vuoto.location = bersaglio
    c = oggetto.constraints.new('TRACK_TO'); c.target = vuoto; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
    return vuoto

def luce(nome, tipo='AREA', pos=(0, 0, 3), potenza=100.0, colore=(1, 1, 1), bersaglio=None, dimensione=1.0, dimensione_y=None,
         forma='SQUARE', cono=45.0, sfumatura=0.15, raggio=0.1, angolo_sole=0.5, visibile=False):
    """Luce di Blender. tipo: POINT (raggio = morbidezza), SUN (potenza = strength in W/m², angolo = ombre morbide),
    SPOT (cono in gradi, sfumatura 0-1 del bordo), AREA (forma SQUARE | RECTANGLE | DISK | ELLIPSE; più è grande,
    più l'ombra è morbida). visibile=True mostra il pannello alla camera (luce «pratica» in scena). La luce del sole non dipende dalla distanza: conta solo la direzione (lezione 55)."""
    L = bpy.data.lights.new(nome, tipo); L.energy = potenza; L.color = colore[:3]
    if tipo == 'AREA':
        L.shape = forma; L.size = dimensione
        if dimensione_y is not None: L.size_y = dimensione_y
    elif tipo == 'SPOT':
        L.spot_size = math.radians(cono); L.spot_blend = sfumatura; L.shadow_soft_size = raggio
    elif tipo == 'POINT':
        L.shadow_soft_size = raggio
    elif tipo == 'SUN':
        L.angle = math.radians(angolo_sole)
    ob = bpy.data.objects.new(nome, L); bpy.context.scene.collection.objects.link(ob); ob.location = pos
    ob.visible_camera = visibile   # in Cycles la camera vede il pannello di un'area light: di norma nascosto
    if bersaglio is not None: punta(ob, bersaglio)
    return ob

def luci_tre_punti(bersaglio=(0, 0, 0), distanza=4.0, altezza=2.5, potenza=350.0, dimensione=2.2, colore_chiave=(1, 1, 1),
                   colore_riempimento=(1, 1, 1), colore_controluce=(1, 1, 1)):
    """Setup a 3 punti «professionale» del corso (lezioni 56 e 58), con la camera sul lato -Y:
    - controluce dietro il soggetto: crea il contorno luminoso che lo stacca dallo sfondo (100% della potenza);
    - chiave davanti a sinistra, vicina e alta (75%);
    - riempimento in DIAGONALE OPPOSTA alla chiave, davanti a destra e più bassa: schiarisce le zone che la chiave
      non raggiunge (50%). Formula «75 e 50»: nel corso 350 / 262,5 / 175 W con luci ad area di dimensione 2,2.
    La dimensione va adattata al modello; con luci giuste non servono luci extra (lezione 58)."""
    bx, by, bz = bersaglio
    d, h = distanza, altezza
    return {
        'controluce': luce('controluce', 'AREA', (bx, by + d, bz + h), potenza, colore_controluce, bersaglio, dimensione),
        'chiave': luce('chiave', 'AREA', (bx - d * 0.8, by - d * 0.75, bz + h), potenza * 0.75, colore_chiave, bersaglio, dimensione),
        'riempimento': luce('riempimento', 'AREA', (bx + d * 0.85, by - d * 0.6, bz + h * 0.25), potenza * 0.5, colore_riempimento, bersaglio, dimensione),
    }

def hdri(percorso, forza=1.0, rot_x=0.0, rot_z=0.0, sfondo_trasparente=False, sfondo_colore=None):
    """Illuminazione da HDRI (lezioni 59 e 63): Environment Texture con nodo Mapping (Ctrl+T di Node Wrangler) per
    ruotarla (Z = direzione della luce attorno al soggetto; X = alzarla, nel corso 40° per illuminare dall'alto) e
    Background per la forza (nel corso 0,7-1). sfondo_trasparente: Film > Transparent, si tiene la luce dell'HDRI ma
    lo sfondo sparisce (poi si compone sopra un fondo). sfondo_colore: in alternativa, la camera vede un colore pieno
    mentre gli oggetti restano illuminati dall'HDRI (Light Path · Is Camera Ray)."""
    sc = bpy.context.scene
    w = bpy.data.worlds.new('mondo hdri'); sc.world = w; w.use_nodes = True
    nt = w.node_tree; nt.nodes.clear()
    coord = nt.nodes.new('ShaderNodeTexCoord'); mapp = nt.nodes.new('ShaderNodeMapping')
    env = nt.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(percorso)
    bg = nt.nodes.new('ShaderNodeBackground'); out = nt.nodes.new('ShaderNodeOutputWorld'); out.is_active_output = True
    nt.links.new(coord.outputs['Generated'], mapp.inputs['Vector']); nt.links.new(mapp.outputs[0], env.inputs['Vector'])
    nt.links.new(env.outputs['Color'], bg.inputs['Color'])
    mapp.inputs['Rotation'].default_value = (math.radians(rot_x), 0, math.radians(rot_z))
    bg.inputs['Strength'].default_value = forza
    if sfondo_colore is not None:
        lp = nt.nodes.new('ShaderNodeLightPath'); bg2 = nt.nodes.new('ShaderNodeBackground'); mix = nt.nodes.new('ShaderNodeMixShader')
        bg2.inputs['Color'].default_value = (*sfondo_colore[:3], 1)
        nt.links.new(lp.outputs['Is Camera Ray'], mix.inputs[0]); nt.links.new(bg.outputs[0], mix.inputs[1]); nt.links.new(bg2.outputs[0], mix.inputs[2])
        nt.links.new(mix.outputs[0], out.inputs['Surface'])
    else:
        nt.links.new(bg.outputs[0], out.inputs['Surface'])
    sc.render.film_transparent = sfondo_trasparente
    return w, mapp, bg

def camera(pos=(0, -8, 2), bersaglio=(0, 0, 0.8), lente=50.0, nome='camera', attiva=True):
    cam = bpy.data.objects.new(nome, bpy.data.cameras.new(nome)); bpy.context.scene.collection.objects.link(cam)
    cam.location = pos; cam.data.lens = lente
    punta(cam, bersaglio)
    if attiva: bpy.context.scene.camera = cam
    return cam

# ---------------------------------------------------------------- animazione
def anima(oggetto, attr, chiavi, interpolazione=None, easing=None, indice=-1):
    """Chiavi [(fotogramma, valore)] su un attributo (anche un socket: attr='default_value').
    interpolazione: 'CONSTANT' | 'LINEAR' | 'BEZIER' | 'SINE' | 'QUAD' | 'CUBIC' | 'EXPO' | 'BACK' | 'ELASTIC' | 'BOUNCE'…
    easing: 'EASE_IN' | 'EASE_OUT' | 'EASE_IN_OUT' (per le interpolazioni «di Robert Penner»)."""
    for f, v in chiavi:
        setattr(oggetto, attr, v) if indice < 0 else getattr(oggetto, attr).__setitem__(indice, v)
        oggetto.keyframe_insert(attr, frame=f, index=indice)
    if interpolazione:
        imposta_interpolazione(oggetto, interpolazione, easing)

def shape_key(oggetto, nome, sposta):
    """Shape key (3DXMentor, lezioni 88-89): la prima chiamata crea «Basis» con la forma originale; ogni chiave è una
    forma alternativa della STESSA mesh (stesso numero di vertici) che si mescola con un valore 0-1 animabile.
    sposta(indice, (x, y, z)) -> nuova posizione o None per lasciare il vertice. Restituisce il key block (.value)."""
    if not oggetto.data.shape_keys: oggetto.shape_key_add(name='Basis', from_mix=False)
    k = oggetto.shape_key_add(name=nome, from_mix=False)
    for i, v in enumerate(k.data):
        p = sposta(i, tuple(v.co))
        if p is not None: v.co = p
    k.value = 0.0
    return k

def controllo(nome='controllo', pos=(0, 0, 0), **proprieta):
    """Oggetto vuoto con proprietà personalizzate (es. apertura=0.0): un solo cursore che guida più cose (lezione 87)."""
    c = bpy.data.objects.new(nome, None); bpy.context.scene.collection.objects.link(c); c.location = pos
    for k, v in proprieta.items(): c[k] = v
    return c

def guida(destinazione, percorso, sorgente, percorso_sorgente, espressione='v', indice=-1):
    """Driver (lezioni 85-87): il valore di destinazione.percorso[indice] diventa espressione(v), con v letto da
    sorgente.percorso_sorgente (es. '["apertura"]' per una proprietà personalizzata, 'rotation_euler[0]' per una
    rotazione). Esempio del corso: il secchio scende di 0,04 × la rotazione della ruota: espressione='0.04 * v'."""
    fc = destinazione.driver_add(percorso, indice) if indice >= 0 else destinazione.driver_add(percorso)
    d = fc.driver; d.type = 'SCRIPTED'
    var = d.variables.new(); var.name = 'v'; var.type = 'SINGLE_PROP'
    var.targets[0].id_type = 'OBJECT' if isinstance(sorgente, bpy.types.Object) else 'KEY'
    var.targets[0].id = sorgente; var.targets[0].data_path = percorso_sorgente
    d.expression = espressione
    return fc

def cerchio_percorso(nome='percorso', raggio=6.0, centro=(0, 0, 1.5), fotogrammi=240):
    """Curva circolare (Bezier circle) per il vincolo Follow Path; path_duration = fotogrammi di un giro."""
    cu = bpy.data.curves.new(nome, 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(3); sp.use_cyclic_u = True
    k = 0.5523 * raggio   # maniglie per un cerchio
    for p, (x, y, hx, hy) in zip(sp.bezier_points, ((raggio, 0, 0, k), (0, raggio, -k, 0), (-raggio, 0, 0, -k), (0, -raggio, k, 0))):
        p.co = (x, y, 0); p.handle_left = (x - hx, y - hy, 0); p.handle_right = (x + hx, y + hy, 0)
    cu.path_duration = fotogrammi; cu.use_path = True
    ob = bpy.data.objects.new(nome, cu); bpy.context.scene.collection.objects.link(ob); ob.location = centro
    return ob

def camera_su_percorso(cam, percorso, chiavi_offset, bersaglio=None, interpolazione='BEZIER'):
    """Camera che gira lungo una curva (lezione 108): Follow Path con offset animato (0 → -100 = un giro intero; il
    segno dà il verso) e Track To su un bersaglio al centro, così guarda sempre il soggetto. La camera parte
    dall'origine: la sua posizione propria va a zero."""
    cam.location = (0, 0, 0)
    for c in list(cam.constraints): cam.constraints.remove(c)
    fp = cam.constraints.new('FOLLOW_PATH'); fp.target = percorso; fp.use_fixed_location = True
    for f, v in chiavi_offset:
        fp.offset_factor = v; fp.keyframe_insert('offset_factor', frame=f)
    if bersaglio is not None: punta(cam, bersaglio)
    imposta_interpolazione(cam, interpolazione)
    return fp

def cambio_camera(fotogramma, cam, nome=None):
    """Marker della timeline legato a una camera: da quel fotogramma la scena usa quella camera (lezione 109)."""
    m = bpy.context.scene.timeline_markers.new(nome or cam.name, frame=fotogramma); m.camera = cam
    return m

def imposta_interpolazione(oggetto, interpolazione, easing=None):
    ad = getattr(oggetto, 'animation_data', None) or getattr(getattr(oggetto, 'id_data', None), 'animation_data', None)
    if not ad or not ad.action: return
    for fc in ad.action.fcurves:
        for k in fc.keyframe_points:
            k.interpolation = interpolazione
            if easing: k.easing = easing


# ---------------------------------------------------------------------------------------------------------------
# Automobili da modelli GLB (Sketchfab): import in scala reale e vernice metallizzata

def importa_auto(glb, lunghezza, rot_z=0.0, nome='auto'):
    """Importa un GLB, lo mette sotto un vuoto `nome`, lo ruota di rot_z gradi (muso verso -Y, come la BMW M3) e lo
    scala alla lunghezza reale in metri, centrato e appoggiato a terra. Restituisce (vuoto, mesh)."""
    from mathutils import Vector
    sc = bpy.context.scene
    prima = set(sc.objects)
    bpy.ops.import_scene.gltf(filepath=glb)
    nuovi = [o for o in sc.objects if o not in prima]
    radice = bpy.data.objects.new(nome, None); sc.collection.objects.link(radice)
    for o in nuovi:
        if o.parent is None: o.parent = radice
    radice.rotation_euler = (0, 0, math.radians(rot_z))
    bpy.context.view_layer.update()
    mesh = [o for o in nuovi if o.type == 'MESH']
    mn, mx = Vector((1e9,) * 3), Vector((-1e9,) * 3)
    for o in mesh:
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c); mn = Vector(map(min, mn, w)); mx = Vector(map(max, mx, w))
    s = lunghezza / max(mx.x - mn.x, mx.y - mn.y)
    radice.scale = (s, s, s)
    radice.location = (-(mn.x + mx.x) / 2 * s, -(mn.y + mx.y) / 2 * s, -mn.z * s)
    bpy.context.view_layer.update()
    return radice, mesh


def vernice_metallizzata(materiale, colore=(0.105, 0.1, 0.085), metallo=0.8, rough=0.34, scagliette=1400.0, bump=0.12):
    """Vernice auto: base metallizzata, trasparente lucido (coat 1 / 0,025) e scagliette (Voronoi minuscolo in bump
    sullo strato colore). Valori predefiniti: BMW Individual «Dravit Grey». `scagliette` è in unità dell'oggetto."""
    nt = materiale.node_tree
    b = next(n for n in nt.nodes if n.bl_idname == 'ShaderNodeBsdfPrincipled')
    for l in list(b.inputs['Base Color'].links): nt.links.remove(l)
    b.inputs['Base Color'].default_value = (*colore, 1)
    b.inputs['Metallic'].default_value = metallo; b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = 1.0; b.inputs['Coat Roughness'].default_value = 0.025
    coord = nt.nodes.new('ShaderNodeTexCoord')
    vor = nt.nodes.new('ShaderNodeTexVoronoi'); vor.inputs['Scale'].default_value = scagliette
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump
    nt.links.new(coord.outputs['Object'], vor.inputs['Vector']); nt.links.new(vor.outputs['Distance'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    materiale.diffuse_color = (0.36, 0.35, 0.32, 1)
    return materiale
