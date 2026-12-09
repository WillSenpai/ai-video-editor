# Divide il pacco di CreativeTrio (Poly Pizza, CC0) in «scatola» e «coperchio» per l'apertura animata in Three.js
import bpy, sys, bmesh
src, out = sys.argv[sys.argv.index('--')+1:][:2]
Z = 0.10855   # bordo inferiore del coperchio (la scatola arriva a 0.1085)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
obj = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
for o in list(bpy.context.scene.objects):
    if o is not obj and o.type != 'MESH': pass
bpy.context.view_layer.objects.active = obj; obj.select_set(True)
obj.parent = None
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
def parte(nome, tieni_sopra):
    o = obj.copy(); o.data = obj.data.copy(); o.name = nome; o.data.name = nome
    bpy.context.scene.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(o.data)
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(0, 0, Z), plane_no=(0, 0, 1))
    via = [f for f in bm.faces if (f.calc_center_median().z > Z) != tieni_sopra]
    bmesh.ops.delete(bm, geom=via, context='FACES')
    bm.to_mesh(o.data); bm.free(); return o
s = parte('scatola', False); c = parte('coperchio', True)
bpy.data.objects.remove(obj)
for o in list(bpy.context.scene.objects):
    if o.name not in ('scatola', 'coperchio'): bpy.data.objects.remove(o)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB')
print('FATTO', [(o.name, len(o.data.polygons)) for o in bpy.context.scene.objects])
