"""Issue #42: one-time move of the uphill wall, walkway and block wall.

The upper east wall goes from 3.235 to 4.045 m and the block wall's foot from
4.46 to 5.36 m, so the walkway lies in the open beyond the lower roof. Stairs,
notch, doors, decks and the lower storey keep their places.

blender --background authoring/cabin/cabin.blend --python-exit-code 1 \
    --python authoring/cabin/move_east_side.py
"""
import ast, bpy, json, math, struct
from pathlib import Path
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
HERE = ROOT / 'authoring/cabin'
scene = bpy.context.scene
if scene.get('east_side_42'):
    raise RuntimeError('move_east_side.py is already applied; edit the saved cabin.blend')
C, S = math.cos(.318), math.sin(.318)
OLD, NEW = 3.235, 4.045            # upper east wall
FOOT_OLD, FOOT = 4.46, 5.36        # block wall foot, passage side
NOTCH_Z, NORTH, SOUTH = 1.645, -2.995, 3.395
local = lambda p: (p.x*C + p.y*S, p.z, p.x*S - p.y*C)
point = lambda x, y, z: (x*C + z*S, x*S - z*C, y)
world = lambda x, y, z: [x*C + z*S - 34.17, y, -x*S + z*C - 7.03]
roof = json.loads((HERE / 'roof-layout.json').read_text())
lower = roof['planes']['lower']
under = lambda x: lower['at'] + lower['slope']*x - .08

def obj(name):
    o = bpy.data.objects[name]
    if not o.matrix_world.is_identity:
        raise RuntimeError(f'{name} has its own transform; expected mesh coordinates in place')
    return o

def shift(name, dx, keep=lambda x, y, z: True):
    n = 0
    for v in obj(name).data.vertices:
        x, y, z = local(v.co)
        if keep(x, y, z):
            v.co = point(x + dx, y, z)
            n += 1
    if not n:
        raise RuntimeError(f'{name}: nothing matched to move')
    print(name, n, 'vertices moved', dx)

def rebuild(name, faces, colors):
    o = obj(name)
    mesh = bpy.data.meshes.new(name)
    verts = [p for f in faces for p in f]
    index, n = [], 0
    for f in faces:
        index.append(list(range(n, n + len(f))))
        n += len(f)
    mesh.from_pydata([point(*p) for p in verts], [], index)
    mesh.update()
    if colors:
        col = mesh.color_attributes.new(name='Color', type='FLOAT_COLOR', domain='CORNER')
        col.data.foreach_set('color', [k for f, c in zip(faces, colors) for _ in f for k in c])
    for m in o.data.materials:
        mesh.materials.append(m)
    o.data = mesh

# Upper storey only. Its faces share corners with the storey below, so the mesh
# is taken apart by face before the wall moves.
walls = obj('Walls and siding').data
faces, colors, moved = [], [], 0
for f in walls.polygons:
    pts = [local(walls.vertices[i].co) for i in f.vertices]
    if min(p[1] for p in pts) > 10.44 and max(p[1] for p in pts) > 10.46:
        far = [p[0] > OLD - .02 for p in pts]
        moved += any(far)
        pts = [(x + NEW - OLD, min(y, under(x + NEW - OLD)), z) if e else (x, y, z)
               for (x, y, z), e in zip(pts, far)]
    faces.append(pts)
    colors.append(tuple(walls.color_attributes['Color'].data[f.loop_indices[0]].color))
if not moved:
    raise RuntimeError('Walls and siding: upper east wall not found')
rebuild('Walls and siding', faces, colors)
print('Walls and siding', moved, 'faces moved')

# The board on the lower roof's north edge started at the old wall.
shift('Fascia and open soffits', NEW + .025 - (OLD + .02),
      lambda x, y, z: abs(x - OLD - .02) < .001 and -3.42 < z < -3.36)

for name in ('East retaining blocks', 'Photo - east wall weathering'):
    shift(name, FOOT - FOOT_OLD)
STUMP = .45
shift('Photo - east bank stump', STUMP)

# Siding above the old flat wall top, carried down behind the lowered top.
src = ast.parse((HERE / 'refine_roof.py').read_text())
gables = {'math': math, 'L': roof, 'groups': {}, 'C': C, 'S': S}
want_fn = {'plane', 'face', 'clipped', 'gable', 'off', 'under'}
want_var = {'WEST', 'RIDGE', 'CORNER', 'JOIN', 'HALF_W', 'WALL_TOP', 'CLAD', 'GABLE'}
for node in src.body:
    names = set()
    if isinstance(node, ast.FunctionDef):
        names = {node.name}
    elif isinstance(node, ast.Assign):
        for t in node.targets:
            names |= {n.id for n in ast.walk(t) if isinstance(n, ast.Name)}
    if names & (want_fn | want_var):
        exec(compile(ast.Module(body=[node], type_ignores=[]), 'refine_roof.py', 'exec'), gables)
g = gables
g['WALL_TOP'] = 12.50
g['gable'](g['HALF_L'], 1, [(-OLD, g['RIDGE'], g['WEST']), (g['RIDGE'], g['NOTCH_X'], g['EAST'])])
g['gable'](-g['HALF_L'], -1, [(-OLD, g['RIDGE'], g['WEST']), (g['RIDGE'], g['CORNER'], g['EAST']),
                             (g['CORNER'], NEW, g['LOWER'])])
g['gable'](NOTCH_Z - .015, 1, [(g['NOTCH_X'], g['JOIN'], g['EAST']), (g['JOIN'], NEW, g['LOWER'])])
faces = [[local(Vector(g['groups']['Gable siding']['v'][i])) for i in f]
         for f in g['groups']['Gable siding']['f']]
colors, n = [], 0
for f in faces:
    colors.append(g['groups']['Gable siding']['c'][n])
    n += len(f)
x = g['NOTCH_X']
top = g['under'](g['EAST'])
for a in (x - .03, x):
    faces.append([(a, 12.50, NOTCH_Z), (a, top(a), NOTCH_Z), (a, top(a), SOUTH), (a, 12.50, SOUTH)])
    colors.append((*g['CLAD'], 1))
rebuild('Gable siding', faces, colors)

# Boards: beside the house wall, and across the court south of it.
old = obj('East passage boards').data
tone = tuple(old.color_attributes['Color'].data[0].color)
COUNT = 45
pitch = (SOUTH - NORTH) / COUNT
faces, colors = [], []
for k in range(COUNT):
    z0, z1 = NORTH + k*pitch + .002, NORTH + (k + 1)*pitch - .002
    x0, x1 = (NEW + .035 if z0 < NOTCH_Z + .02 else OLD + .035), FOOT - .02
    p = [(x0, 10.38, z0), (x1, 10.38, z0), (x1, 10.38, z1), (x0, 10.38, z1),
         (x0, 10.45, z0), (x1, 10.45, z0), (x1, 10.45, z1), (x0, 10.45, z1)]
    for ids in [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]:
        faces.append([p[i] for i in ids])
        colors.append(tone)
rebuild('East passage boards', faces, colors)
rebuild('Cabin clearance 07', [[(OLD + .035, 10.30, NORTH), (FOOT, 10.30, NORTH),
                                (FOOT, 10.30, SOUTH), (OLD + .035, 10.30, SOUTH)]], None)

# The paving's north corner follows the walkway out to the block wall.
corner = lambda x, y, z: abs(x - 4.9) < .002 and abs(z - SOUTH) < .002
for name in ('Entrance ground paving', 'Entrance compacted ground', 'Entrance paved ground clearance'):
    shift(name, FOOT - 4.9, corner)

# Bank behind the wall: its crest, then the fine survey uphill.
meta = json.loads((ROOT / 'assets/terrain/meta_fine.json').read_text())['grid']
raw = (ROOT / 'assets/terrain/heightmap_fine.bin').read_bytes()
def survey(x, z):
    wx, _, wz = world(x, 0, z)
    lat = 48.989009 - wz/111320
    lon = -123.085318 + wx/(111320*math.cos(math.radians(48.989009)))
    r, j = (meta['north_lat'] - lat)/meta['cellsize_deg'], (lon - meta['west_lon'])/meta['cellsize_deg']
    i, k = int(r), int(j)
    t, u = r - i, j - k
    h = lambda a, b: struct.unpack_from('<h', raw, (a*meta['ncols'] + b)*2)[0]*meta['scale_m']
    return (h(i, k)*(1-u) + h(i, k+1)*u)*(1-t) + (h(i+1, k)*(1-u) + h(i+1, k+1)*u)*t
entrance = json.loads((HERE / 'entrance-layout.json').read_text())
xs, zs = [5.84, 7.3, 9.5], entrance['bank']['z']
rows = []
for z in zs:
    crest = 11.85 if z < -.9 else 12.05 if z < .9 else 12.25
    rows.append([[xs[0], crest - .04, z]] + [[x, survey(x, z), z] for x in xs[1:]])
triangles = []
for a, b in zip(rows, rows[1:]):
    for i in range(len(xs) - 1):
        triangles += [[world(*p) for p in (a[i], a[i+1], b[i+1])],
                      [world(*p) for p in (a[i], b[i+1], b[i])]]
outline = entrance['pavedLanding']['outline']
outline[1] = [FOOT, SOUTH]
for i in range(1, len(outline) - 1):
    triangles.append([world(x, 10.28, z) for x, z in (outline[0], outline[i], outline[i+1])])
scene['entrance_grade'] = json.dumps({'triangles': triangles, 'fade': 1.0})

entrance['bank'].update(x=xs, heights=[[p[1] for p in r] for r in rows])
entrance['routes'][2] = [[3.81, 3.85], [4.7, 2.9], [4.7, -2.7]]
(HERE / 'entrance-layout.json').write_text(json.dumps(entrance, indent=2) + '\n')
p = HERE / 'east-wall-layout.json'
wall = json.loads(p.read_text())
wall['wall']['passageFace'] = FOOT
wall['houseWall'] = NEW
p.write_text(json.dumps(wall, indent=2) + '\n')
p = HERE / 'stair-east-layout.json'
stair = json.loads(p.read_text())
stair['stump']['centre'][0] += STUMP
p.write_text(json.dumps(stair, indent=2) + '\n')
print('bank heights', [[round(p[1], 2) for p in r] for r in rows])
scene['east_side_42'] = json.dumps({'houseWall': NEW, 'blockWallFoot': FOOT})
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(HERE / 'cabin.blend'), compress=True)
