"""Issue #42: one-time move of the deck table and chairs onto the narrowed deck.

The deck was narrowed in refine_deck_width_tree.py and its furniture stayed where
it was, one chair past the rail and the table through it. Places are in
upper-deck-layout.json. The chair past the rail goes to the north side of the table.

blender --background authoring/cabin/cabin.blend --python-exit-code 1 \
    --python authoring/cabin/move_deck_furniture.py
"""
import bpy, json, math
from pathlib import Path

HERE = Path(__file__).resolve().parent
scene = bpy.context.scene
if scene.get('deck_furniture_42'):
    raise RuntimeError('move_deck_furniture.py is already applied; edit the saved cabin.blend')
layout = json.loads((HERE / 'upper-deck-layout.json').read_text())['furniture']
C, S = math.cos(.318), math.sin(.318)


def move(obj, pieces, reach):
    """pieces: (old centre, new centre, quarter turns). Every vertex must belong to one."""
    inverse, moved = obj.matrix_world.inverted(), [0] * len(pieces)
    for v in obj.data.vertices:
        p = obj.matrix_world @ v.co
        x, z = p.x * C + p.y * S, p.x * S - p.y * C
        near = [i for i, (old, _, _) in enumerate(pieces) if math.dist((x, z), old) < reach]
        if len(near) != 1:
            raise RuntimeError(f'{obj.name}: the vertex at {x:.2f}, {z:.2f} belongs to {len(near)} pieces, not one')
        old, new, turns = pieces[near[0]]
        dx, dz = x - old[0], z - old[1]
        for _ in range(turns):
            dx, dz = -dz, dx
        x, z = new[0] + dx, new[1] + dz
        p.x, p.y = x * C + z * S, x * S - z * C
        v.co = inverse @ p
        moved[near[0]] += 1
    obj.data.update()
    print(obj.name, 'vertices moved', moved)


north, south, east = (tuple(c['centre']) for c in layout['chairs'])
move(bpy.data.objects['Video - deck table'], [((-5.3, -1.9), tuple(layout['table']['centre']), 0)], .7)
move(bpy.data.objects['Video - deck chairs'], [((-6.4, -1.9), north, 1), ((-5.3, -.8), south, 0),
                                              ((-4.2, -1.9), east, 0)], .5)
scene['deck_furniture_42'] = json.dumps(layout)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(HERE / 'cabin.blend'), compress=True)
