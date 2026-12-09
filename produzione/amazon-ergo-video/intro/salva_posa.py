# Salva la posa del personaggio 3D messa a mano in Blender (per William).
# Uso: in Blender, area «Text Editor» → Apri questo file → «Run Script» (Alt+P).
# Scrive intro/posa-B-william.json (rotazione, posizione e scala di ogni osso); la copia precedente va in
# intro/pose-precedenti/ con data e ora, così una posa sbagliata si recupera. Poi lancia rigenera-gesto.cmd.
import bpy, json, os, shutil, time

QUI = r'C:\Users\William Casotto\AI Video Editor\produzione\amazon-ergo-video\intro'
FILE = os.path.join(QUI, 'posa-B-william.json')

rig = bpy.context.object if bpy.context.object and bpy.context.object.type == 'ARMATURE' else None
if rig is None:
    rig = next((o for o in bpy.data.objects if o.type == 'ARMATURE'), None)
if rig is None:
    raise RuntimeError('Nessuno scheletro (armatura) nella scena')

if os.path.exists(FILE):
    vecchie = os.path.join(QUI, 'pose-precedenti'); os.makedirs(vecchie, exist_ok=True)
    shutil.copy2(FILE, os.path.join(vecchie, time.strftime('posa-B-william-%Y%m%d-%H%M%S.json')))

d = {pb.name: dict(eul=list(pb.rotation_euler), q=list(pb.rotation_quaternion), loc=list(pb.location),
                   sc=list(pb.scale), mode=pb.rotation_mode) for pb in rig.pose.bones}
with open(FILE, 'w', encoding='utf-8') as f:
    json.dump(d, f, indent=0)
msg = f'Posa salvata: {len(d)} ossa di «{rig.name}» in {FILE}'
print(msg)
try:
    bpy.context.window_manager.popup_menu(lambda s, c: s.layout.label(text=msg), title='Posa salvata', icon='CHECKMARK')
except Exception:
    pass
