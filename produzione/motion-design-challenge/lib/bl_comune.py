# Utilità condivise dagli script Blender della challenge.
# Regole (memoria «blender-portatile»): in -b le mesh si fanno con from_pydata; i nodi hanno nomi italiani,
# quindi si svuotano e si ricreano. Lo stato di ogni fotogramma è funzione del solo tempo t (secondi).
import bpy, sys, os, json, math, time

QUI = os.path.dirname(os.path.abspath(__file__))
RADICE = os.path.normpath(os.path.join(QUI, '..'))


def argomenti():
    """blender -b -P scena.py -- <uscita> [fotogrammi: 1,50,90-95 | tutti]"""
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    uscita = a[0] if a else None
    fotogrammi = None
    if len(a) > 1 and a[1] != 'tutti':
        fotogrammi = []
        for parte in a[1].split(','):
            if '-' in parte:
                x, y = parte.split('-'); fotogrammi += list(range(int(x), int(y) + 1))
            else:
                fotogrammi.append(int(parte))
    return uscita, fotogrammi


def configurazione(cartella_concept):
    with open(os.path.join(RADICE, 'config.json'), encoding='utf-8') as f:
        cfg = json.load(f)
    p = os.path.join(cartella_concept, 'concept.json')
    if os.path.exists(p):
        with open(p, encoding='utf-8') as f:
            c = json.load(f)
        cfg.update(c.get('override', {}))
        cfg['concept'] = c
    return cfg


def scena(cfg, durata_s, profilo=None, campioni=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for tipo in ('OPTIX', 'CUDA'):
        try:
            prefs.compute_device_type = tipo; prefs.get_devices()
            if any(d.type == tipo for d in prefs.devices):
                for d in prefs.devices: d.use = (d.type == tipo)
                sc.cycles.device = 'GPU'; print('Cycles su GPU:', tipo); break
        except Exception:
            pass
    profilo = profilo or os.environ.get('BL_PROFILO') or cfg['blender']['profilo']
    c = sc.cycles
    c.use_adaptive_sampling = True
    if profilo == 'veloce':
        c.adaptive_threshold = 0.03; c.samples = campioni or 64
        c.max_bounces = 6; c.glossy_bounces = 4; c.diffuse_bounces = 2; c.transmission_bounces = 4
        c.caustics_reflective = c.caustics_refractive = False
    elif profilo == 'vetro':
        c.adaptive_threshold = 0.02; c.samples = campioni or 192
        c.max_bounces = 16; c.glossy_bounces = 8; c.diffuse_bounces = 3; c.transmission_bounces = 14
        c.caustics_reflective = c.caustics_refractive = True; c.blur_glossy = 0.6
    elif profilo == 'volume':
        c.adaptive_threshold = 0.03; c.samples = campioni or 128
        c.max_bounces = 6; c.volume_bounces = 1; c.diffuse_bounces = 2
    else:   # pieno
        c.adaptive_threshold = 0.01; c.samples = campioni or 256; c.max_bounces = 12
    if os.environ.get('BL_CAMPIONI'):
        c.samples = int(os.environ['BL_CAMPIONI'])
    c.use_denoising = True; c.denoiser = 'OPTIX'; c.denoising_use_gpu = True
    sc.render.use_persistent_data = True
    sc.render.resolution_x, sc.render.resolution_y = cfg['larghezza'], cfg['altezza']
    sc.render.resolution_percentage = int(os.environ.get('BL_PERC', '100'))
    sc.render.fps = cfg['fps']
    sc.frame_start, sc.frame_end = 1, int(round(durata_s * cfg['fps']))
    sc.render.image_settings.file_format = 'PNG'
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    print('Profilo:', profilo, 'campioni', c.samples)
    return sc


def nodi(materiale_o_mondo):
    materiale_o_mondo.use_nodes = True
    nt = materiale_o_mondo.node_tree; nt.nodes.clear(); return nt


def principled(nome, colore=(0.5, 0.5, 0.5), rough=0.5, metal=0.0, **extra):
    m = bpy.data.materials.new(nome); nt = nodi(m)
    b = nt.nodes.new('ShaderNodeBsdfPrincipled'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(b.outputs[0], o.inputs[0])
    b.inputs['Base Color'].default_value = (*colore, 1); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    for k, v in extra.items():
        b.inputs[k].default_value = v
    return m, b


def emissivo(nome, colore, forza):
    m = bpy.data.materials.new(nome); nt = nodi(m)
    e = nt.nodes.new('ShaderNodeEmission'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    e.inputs['Color'].default_value = (*colore, 1); e.inputs['Strength'].default_value = forza
    nt.links.new(e.outputs[0], o.inputs[0]); return m, e


def mesh(nome, vert, facce, mat=None, liscia=False, collezione=None):
    me = bpy.data.meshes.new(nome); me.from_pydata(vert, [], facce); me.update()
    if liscia:
        for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new(nome, me)
    (collezione or bpy.context.scene.collection).objects.link(ob)
    if mat: me.materials.append(mat)
    return ob


def piano(nome, w, h, mat=None):
    return mesh(nome, [(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [(0, 1, 2, 3)], mat)


def uv_sfera(nome, r=1.0, seg=96, anelli=48, mat=None):
    v, f = [], []
    for i in range(anelli + 1):
        th = math.pi * i / anelli
        for j in range(seg):
            ph = 2 * math.pi * j / seg
            v.append((r * math.sin(th) * math.cos(ph), r * math.sin(th) * math.sin(ph), r * math.cos(th)))
    for i in range(anelli):
        for j in range(seg):
            a = i * seg + j; b = i * seg + (j + 1) % seg
            f.append((a, b, b + seg, a + seg))
    return mesh(nome, v, f, mat, liscia=True)


def camera(nome='camera', lente=50):
    cd = bpy.data.cameras.new(nome); cd.lens = lente
    ob = bpy.data.objects.new(nome, cd); bpy.context.scene.collection.objects.link(ob)
    bpy.context.scene.camera = ob; return ob


def guarda(ob, pos, bersaglio, rollio=0.0):
    from mathutils import Vector, Quaternion
    ob.location = Vector(pos)
    q = (Vector(bersaglio) - Vector(pos)).to_track_quat('-Z', 'Y')
    ob.rotation_mode = 'QUATERNION'
    ob.rotation_quaternion = q @ Quaternion((0, 0, 1), rollio)


# ---- curve di tempo (stesse forme GSAP)
def clamp(x, a=0.0, b=1.0): return a if x < a else b if x > b else x
def fase(t, t0, t1): return clamp((t - t0) / (t1 - t0)) if t1 > t0 else float(t >= t0)
def lin(a, b, k): return a + (b - a) * k
def sine_io(k): return -(math.cos(math.pi * k) - 1) / 2
def cubic_io(k): return 4 * k ** 3 if k < 0.5 else 1 - (-2 * k + 2) ** 3 / 2
def expo_out(k): return 1.0 if k >= 1 else 1 - 2 ** (-10 * k)
def expo_io(k):
    if k <= 0: return 0.0
    if k >= 1: return 1.0
    return 2 ** (20 * k - 10) / 2 if k < 0.5 else (2 - 2 ** (-20 * k + 10)) / 2
def back_out(k, s=1.70158): k -= 1; return k * k * ((s + 1) * k + s) + 1
def smooth(k): return k * k * (3 - 2 * k)


def rendi(sc, uscita, fotogrammi, prepara):
    """prepara(t) imposta la scena al tempo t; poi rende i fotogrammi (1-based) in uscita/fNNNN.png."""
    os.makedirs(uscita, exist_ok=True)
    fot = fotogrammi or list(range(sc.frame_start, sc.frame_end + 1))
    for f in fot:
        t0 = time.time()
        sc.frame_set(f)
        prepara((f - 1) / sc.render.fps)
        sc.render.filepath = os.path.join(uscita, 'f%04d.png' % f)
        bpy.ops.render.render(write_still=True)
        print('FOTOGRAMMA %d in %.1f s' % (f, time.time() - t0), flush=True)


def salva_master(percorso):
    bpy.ops.wm.save_as_mainfile(filepath=percorso, compress=True)
