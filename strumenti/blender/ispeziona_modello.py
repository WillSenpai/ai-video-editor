# Ispeziona un modello 3D (GLB/glTF) senza renderizzarlo: oggetti, materiali, texture, dimensioni e scala.
# Uso: blender.exe -b -P strumenti/blender/ispeziona_modello.py -- <file.glb>
import bpy, sys, os
from mathutils import Vector
f = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=f)
mesh = [o for o in bpy.context.scene.objects if o.type == 'MESH']
print('ISPEZIONE', os.path.basename(f), f'{os.path.getsize(f) / 1e6:.1f} MB')
print('oggetti', len(bpy.context.scene.objects), 'mesh', len(mesh), 'tipi', sorted({o.type for o in bpy.context.scene.objects}))
mn, mx = Vector((1e9,) * 3), Vector((-1e9,) * 3)
for o in mesh:
    for c in o.bound_box:
        w = o.matrix_world @ Vector(c); mn = Vector(map(min, mn, w)); mx = Vector(map(max, mx, w))
d = mx - mn
print('ingombro (m): x %.3f  y %.3f  z %.3f' % tuple(d), ' min', tuple(round(x, 3) for x in mn), ' max', tuple(round(x, 3) for x in mx))
print('facce totali', sum(len(o.data.polygons) for o in mesh))
mats = sorted({m.name for o in mesh for m in o.data.materials if m})
print('materiali', len(mats)); [print('  -', m) for m in mats]
imgs = [i for i in bpy.data.images if i.size[0]]
print('immagini', len(imgs)); [print('  -', i.name, i.size[:]) for i in imgs]
print('nomi mesh (primi 40):'); [print('  ·', o.name, len(o.data.polygons)) for o in sorted(mesh, key=lambda o: -len(o.data.polygons))[:40]]
