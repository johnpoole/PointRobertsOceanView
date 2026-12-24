"""Issue #42: one-time removal of the chair that hung past the deck rail.

move_deck_furniture.py had brought it to the north side of the table. The owner
wants it gone. The other two chairs and the table stay.

blender --background authoring/cabin/cabin.blend --python-exit-code 1 \
    --python authoring/cabin/remove_deck_chair.py
"""
import bmesh, bpy, json, math
from pathlib import Path

HERE = Path(__file__).resolve().parent
scene = bpy.context.scene
if scene.get('deck_chair_removed_42'):
    raise RuntimeError('remove_deck_chair.py is already applied; edit the saved cabin.blend')
path = HERE / 'upper-deck-layout.json'
layout = json.loads(path.read_text())
gone = [c for c in layout['furniture']['chairs'] if c['faces'] == 'south']
if len(gone) != 1:
    raise RuntimeError(f'{path.name}: expected one chair facing south, found {len(gone)}')
C, S = math.cos(.318), math.sin(.318)
obj = bpy.data.objects['Video - deck chairs']
mesh = bmesh.new()
mesh.from_mesh(obj.data)
verts = []
for v in mesh.verts:
    p = obj.matrix_world @ v.co
    if math.dist((p.x*C + p.y*S, p.x*S - p.y*C), gone[0]['centre']) < .5:
        verts.append(v)
if len(verts) != 144 or len(mesh.verts) != 432:
    raise RuntimeError(f'{obj.name}: matched {len(verts)} of {len(mesh.verts)} vertices; expected one chair, 144 of 432')
bmesh.ops.delete(mesh, geom=verts, context='VERTS')
mesh.to_mesh(obj.data)
mesh.free()
obj.data.update()
layout['furniture']['chairs'].remove(gone[0])
layout['furniture']['source'] = ('The video shows a round table and three simple chairs on the north bay. The owner had one chair '
                                 'removed. Where the rest stand is an estimate that keeps all of them on the boards.')
path.write_text(json.dumps(layout, indent=2) + '\n')
scene['deck_chair_removed_42'] = True
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(HERE / 'cabin.blend'), compress=True)
print('chairs left', len(obj.data.vertices) // 144)
