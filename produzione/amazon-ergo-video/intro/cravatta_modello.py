"""Cravatta modellata (William 07/12: «utilizziamo modellazione vera»).

Il buco a V del completo MPFB (dove c'era la cravatta originale) è chiuso in personaggio-3d.py dentro la mesh
della giacca: camicia sopra lo scollo, maglione sotto. Qui si modella solo la cravatta, con volume vero:
nodo bombato a tronco di piramide e lama corta che arriva alla punta dello scollo (sembra infilarsi nel maglione).
Si appoggia sulla superficie misurata con i raggi nella posa corrente ed è figlia dell'osso mixamorig:Spine2.

Uso: import cravatta_modello; cravatta_modello.modella(rig, mat_cravatta)
"""
import bpy, bmesh
from mathutils import Vector, Matrix

OSSO = 'mixamorig:Spine2'


def _oggetto(nome, bm, mat, rig):
    me = bpy.data.meshes.new(nome); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    old = bpy.data.objects.get(nome)
    if old: bpy.data.objects.remove(old, do_unlink=True)
    ob = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(ob)
    me.materials.append(mat)
    # figlio dell'osso nella posa corrente: vertici in coordinate mondo, matrice mondo = identità
    ob.parent = rig; ob.parent_type = 'BONE'; ob.parent_bone = OSSO
    pb = rig.pose.bones[OSSO]
    coda = rig.matrix_world @ pb.matrix @ Matrix.Translation((0, pb.bone.length, 0))
    ob.matrix_parent_inverse = coda.inverted(); ob.matrix_basis = Matrix.Identity(4)
    return ob


def _marca(ob, coppie):
    idx = {tuple(sorted(e.vertices)): e for e in ob.data.edges}
    for a, b in coppie:
        e = idx.get(tuple(sorted((a, b))))
        if e: e.use_freestyle_mark = True


def modella(rig, mat_cravatta, larghezza_nodo=0.036):
    sc = bpy.context.scene; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    collo = rig.matrix_world @ rig.pose.bones['mixamorig:Neck'].head
    zc, xc = collo.z, collo.x

    def superficie(x, z):
        """y della stoffa davanti (giacca chiusa); il raggio parte davanti e ignora la cravatta stessa."""
        o = Vector((x, -1.0, z))
        for _ in range(4):
            h = sc.ray_cast(dg, o, Vector((0, 1, 0)))
            if not h[0]: return None
            if h[4].name != 'cravatta': return h[1].y
            o = h[1] + Vector((0, 1e-4, 0))
        return None

    # profilo: (z, mezza larghezza, rilievo). Nodo bombato, strozzatura, lama corta fino alla punta dello scollo
    zt = zc - 0.032; nodo_h = 0.04; hw = larghezza_nodo / 2
    prof = [(zt, hw, 0.012), (zt - nodo_h * 0.3, hw * 0.97, 0.016), (zt - nodo_h * 0.7, hw * 0.75, 0.014),
            (zt - nodo_h, hw * 0.5, 0.010), (zt - nodo_h - 0.005, 0.0105, 0.0045)]
    zfine = zt - nodo_h - 0.035                                       # punta dello scollo a V
    for k in range(1, 5):
        t = k / 4; prof.append((zt - nodo_h - 0.005 + (zfine - (zt - nodo_h - 0.005)) * t, 0.0105 + 0.004 * t, 0.0045))
    C = 6; us = [-1 + 2 * i / C for i in range(C + 1)]
    # profondità della stoffa sotto ogni riga: mediana su 5 punti (robusta ai bordi della membrana)
    base = []
    for z, w, _ in prof:
        ys = sorted(y for y in (superficie(xc + u * w * 1.3, z) for u in (-1, -0.5, 0, 0.5, 1)) if y is not None)
        base.append(ys[len(ys) // 2] if ys else -0.12)
    bm = bmesh.new(); fronte = []; retro = []
    for (z, w, ril), yb in zip(prof, base):
        fronte.append([bm.verts.new(Vector((xc + u * w, yb - 0.0015 - ril * (0.45 + 0.55 * (1 - u * u)), z))) for u in us])
        retro.append([bm.verts.new(Vector((xc + u * w, yb - 0.0005, z))) for u in us])
    for a, b in zip(fronte, fronte[1:]):
        for i in range(C): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    for a, b in zip(retro, retro[1:]):
        for i in range(C): bm.faces.new((a[i + 1], a[i], b[i], b[i + 1]))
    for k in range(len(fronte) - 1):
        bm.faces.new((fronte[k][0], fronte[k + 1][0], retro[k + 1][0], retro[k][0]))
        bm.faces.new((retro[k][C], retro[k + 1][C], fronte[k + 1][C], fronte[k][C]))
    bm.faces.new(fronte[0] + list(reversed(retro[0]))); bm.faces.new(list(reversed(fronte[-1])) + retro[-1])
    bm.verts.index_update()
    piega = [(fronte[3][i].index, fronte[3][i + 1].index) for i in range(C)]   # fondo del nodo
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    cravatta = _oggetto('cravatta', bm, mat_cravatta, rig); _marca(cravatta, piega)
    print('CRAVATTA modellata: x', round(xc, 3), 'nodo z', round(zt, 3), 'fine z', round(zfine, 3), 'stoffa y', [round(y, 3) for y in base])
    return cravatta
