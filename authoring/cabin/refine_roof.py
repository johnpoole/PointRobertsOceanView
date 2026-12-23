"""Issue #42: one-time roof, eaves and chimney replacement on the saved source.

Replaces the single-plane east slope and the estimated chimney with the stepped
roof in roof-layout.json. Walls, notch, doors, decks and stairs keep their places;
only the wall tops are fitted to the new underside.

blender --background authoring/cabin/cabin.blend --python-exit-code 1 \
    --python authoring/cabin/refine_roof.py
"""
import bpy, json, math, random
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
scene = bpy.context.scene
if scene.get('roof_42'):
    raise RuntimeError('refine_roof.py is already applied; edit the saved cabin.blend')
L = json.loads((ROOT / 'authoring/cabin/roof-layout.json').read_text())
model = bpy.data.collections['MODEL - exported cabin and access']
paint = bpy.data.materials['Cabin vertex colours']
rng = random.Random(42)
C, S = math.cos(.318), math.sin(.318)
groups = {}

plane = lambda n: (lambda x, p=L['planes'][n]: p['at'] + p['slope'] * x)
WEST, EAST, LOWER = plane('west'), plane('east'), plane('lower')
RIDGE, WE, G = L['ridge'], L['westEave'], L['gable']
CORNER, DOOR, LE = (L['eastEave'][k] for k in ('corners', 'overDoor', 'lower'))
JOG, LN, LS, JOIN = L['jog'], L['lowerNorth'], L['lowerSouth'], L['join']
FU, FN = L['flashing']['upper'], L['flashing']['north']
HALF_W, HALF_L, NOTCH_X, NOTCH_Z = 3.235, 3.395, 1.633, 1.645
WALL_TOP = 12.71

def rgb(h, k=1.0):
    """sRGB hex to the linear values the vertex colours hold."""
    out = []
    for i in (16, 8, 0):
        v = ((h >> i) & 255) / 255
        out.append(min(1, k * (v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4)))
    return tuple(out)

METAL, EDGE, CAP, RIB = rgb(0x646a78), rgb(0x565c69), rgb(0x6a7180), rgb(0x545a67)
FASCIA, GUTTER, GUARD = rgb(0xcfc4b0), rgb(0xd8d2c0), rgb(0x9a9484)
WARM, GREY, OLD, TAIL = 0xa8714f, 0x968c7c, 0x5e554a, rgb(0x5b4030)
CLAD, LAP = (.024, .032, .04), (.017, .023, .028)

def face(name, pts, color):
    g = groups.setdefault(name, {'v': [], 'f': [], 'c': []})
    n = len(g['v'])
    g['v'] += [(x*C + z*S, x*S - z*C, y) for x, y, z in pts]
    g['f'].append(list(range(n, n + len(pts))))
    g['c'] += [(*color, 1)] * len(pts)

def bar(name, x0, x1, z0, z1, lo, hi, color):
    """A box whose top and bottom may follow a slope; lo and hi are y or f(x)."""
    lo = lo if callable(lo) else (lambda x, v=lo: v)
    hi = hi if callable(hi) else (lambda x, v=hi: v)
    p = [(x0, lo(x0), z0), (x1, lo(x1), z0), (x1, lo(x1), z1), (x0, lo(x0), z1),
         (x0, hi(x0), z0), (x1, hi(x1), z0), (x1, hi(x1), z1), (x0, hi(x0), z1)]
    for ids in [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]:
        face(name, [p[i] for i in ids], color)

off = lambda f, d: (lambda x: f(x) + d)

# --- metal sheets, ribs, ridge and the flashing where the pitch changes
SHEETS = [(WE, RIDGE, -G, G, WEST), (RIDGE, JOIN, -G, G, EAST),
          (JOIN, CORNER, -G, LN, EAST), (JOIN, DOOR, LS, JOG, EAST),
          (JOIN, CORNER, JOG, G, EAST), (JOIN, LE, LN, LS, LOWER)]
for x0, x1, z0, z1, f in SHEETS:
    bar('Roof shell', x0, x1, z0, z1, off(f, -.05), f, METAL)
bar('Roof shell', RIDGE - .16, RIDGE, -G - .02, G + .02, off(WEST, .036), off(WEST, .048), CAP)
bar('Roof shell', RIDGE, RIDGE + .16, -G - .02, G + .02, off(EAST, .036), off(EAST, .048), CAP)
bar('Roof shell', FU, JOIN, FN, LS, EAST, off(EAST, .022), CAP)
bar('Roof shell', JOIN - .012, JOIN, FN, LS, LOWER, off(EAST, .022), EDGE)

CH = L['chimney']
def rib(x0, x1, z, f):
    bar('Standing seams', x0, x1, z - .011, z + .011, f, off(f, .04), RIB)
z = G - .05
while z > -G + .05:
    rib(WE, RIDGE - .1, z, WEST)
    # The main sheets stop at the flashing where the lower roof meets them.
    end = FU if FN < z < LS else CORNER if z < LN or z > JOG else DOOR
    rib(RIDGE + .1, end, z, EAST)
    if LN + .05 < z < LS - .05:
        behind = CH['north'] - .02 < z < CH['south'] + .02
        rib(CH['east'] + .02 if behind else JOIN, LE, z, LOWER)
    z -= L['seam']

# --- edges: a metal trim standing over a pale board
EAVES = 'Fascia and open soffits'
def rake(x0, x1, z, out, f, board=True):
    a, b = sorted((z, z + out * .02))
    bar(EAVES, x0, x1, a, b, off(f, -.095), off(f, .035), EDGE)
    a, b = sorted((z - out * .05, z + out * .02))
    bar(EAVES, x0, x1, a, b, off(f, .025), off(f, .035), EDGE)
    if board:
        a, b = sorted((z, z - out * .04))
        bar(EAVES, x0, x1, a, b, off(f, -.205), off(f, -.05), FASCIA)
def eave(x, z0, z1, out, f):
    a, b = sorted((x, x + out * .02))
    bar(EAVES, a, b, z0, z1, f(x) - .09, f(x) + .005, EDGE)
    a, b = sorted((x, x - out * .04))
    bar(EAVES, a, b, z0, z1, f(x) - .25, f(x) - .05, FASCIA)
for side in (-1, 1):
    rake(WE, RIDGE, side * G, side, WEST)
    rake(RIDGE, CORNER, side * G, side, EAST)
rake(CORNER, DOOR, JOG, 1, EAST)
rake(JOIN, LE, LS, 1, LOWER, board=False)
rake(JOIN, LE, LN, -1, LOWER, board=False)
bar(EAVES, HALF_W + .02, LE, LN, LN + .04, off(LOWER, -.205), off(LOWER, -.05), FASCIA)
bar(EAVES, DOOR, LE, LS - .04, LS, off(LOWER, -.205), off(LOWER, -.05), FASCIA)
eave(WE, -G, G, -1, WEST)
eave(CORNER, -G, LN, 1, EAST)
eave(CORNER, JOG, G, 1, EAST)
eave(DOOR, LS, JOG, 1, EAST)
eave(LE, LN, LS, 1, LOWER)

# --- open undersides: boards laid along the ridge, and a tail every 0.61 m
def boards(x0, x1, z0, z1, f, tone, vary=.14):
    n = max(1, round((x1 - x0) / .14))
    w = (x1 - x0) / n
    for k in range(n):
        a = x0 + k * w
        bar(EAVES, a + .002, a + w - .002, z0, z1, off(f, -.075), off(f, -.05),
            rgb(tone, 1 + rng.uniform(-vary, vary)))
for z0, z1, tone in [(HALF_L, G - .04, WARM), (-G + .04, -HALF_L, GREY)]:
    boards(WE + .04, RIDGE, z0, z1, WEST, tone)
    boards(RIDGE, CORNER - .04, z0, z1, EAST, tone)
    for k in range(-4, 5):
        x = RIDGE + k * L['rafter']
        f = WEST if k < 0 else EAST
        bar(EAVES, x - .02, x + .02, z0, z1, off(f, -.165), off(f, -.075), TAIL)
boards(WE + .04, -HALF_W, -HALF_L, HALF_L, WEST, 0x2b3238, .05)
boards(NOTCH_X, DOOR - .04, LS, JOG - .04, EAST, OLD)
boards(HALF_W, LE - .04, LN + .04, LS - .04, LOWER, OLD)

# --- gutters under the uphill eaves, round the step and down the lower roof's side
GUT = 'Eave gutters'
def gutter(x0, x1, z0, z1, top):
    top = top if callable(top) else (lambda x, v=top: v)
    bar(GUT, x0, x1, z0, z1, off(top, -.09), off(top, -.006), GUTTER)
    bar(GUT, x0 + .012, x1 - .012, z0 + .012, z1 - .012, off(top, -.006), top, GUARD)
level = EAST(DOOR) - .10
gutter(DOOR + .02, DOOR + .14, LS + .14, JOG + .14, level)
gutter(CORNER + .02, DOOR + .02, JOG + .02, JOG + .14, level)
gutter(CORNER + .02, CORNER + .14, JOG + .14, JOG + .42, level)
gutter(DOOR + .02, LE + .02, LS + .02, LS + .14, off(LOWER, -.10))
gutter(LE + .02, LE + .14, LN - .02, LS + .14, LOWER(LE) - .10)

# --- chimney: brick two and a half wide by two deep, rendered top, moulded rim
CHIM = 'Brick chimney'
x0, x1, z0, z1 = CH['west'], CH['east'], CH['north'], CH['south']
bar(CHIM, x0 + .004, x1 - .004, z0 + .004, z1 - .004, 10.45, CH['ledge'], rgb(0x352c28))
bar(CHIM, x0 - .012, x1 + .012, z0 - .012, z1 + .012, 12.6, CH['base'], EDGE)
bar(CHIM, x1, x1 + .06, z0 - .04, z1 + .04, LOWER, off(LOWER, .02), CAP)
rows = round((CH['ledge'] - CH['base']) / L['chimney']['course'])
h = (CH['ledge'] - CH['base']) / rows
JOINT = .005
for r in range(rows):
    a, b = CH['base'] + r * h + JOINT, CH['base'] + (r + 1) * h - JOINT
    proud = .008 if r == rows - 1 else 0
    for axis, lo, hi, units in [('z', z0, z1, 2.5), ('x', x0, x1, 2)]:
        w = (hi - lo) / units
        for side in (0, 1):
            t = lo - (w / 2 if (r + (axis == 'x')) % 2 else 0)
            while t < hi - .01:
                p, q = max(t, lo) + JOINT * (t > lo), min(t + w, hi) - JOINT * (t + w < hi)
                t += w
                if q - p < .02:
                    continue
                tone = rgb(0x5c4742, rng.uniform(.72, 1.2))
                if axis == 'z':
                    x = x1 + proud if side else x0 - proud
                    face(CHIM, [(x, a, p), (x, b, p), (x, b, q), (x, a, q)], tone)
                else:
                    zz = z1 + proud if side else z0 - proud
                    face(CHIM, [(p, a, zz), (q, a, zz), (q, b, zz), (p, b, zz)], tone)
cx, cz, top, ledge = (x0 + x1) / 2, (z0 + z1) / 2, CH['top'], CH['ledge']
bar(CHIM, x0 - .008, x1 + .008, z0 - .008, z1 + .008, ledge - .004, ledge + .008, rgb(0x5a5f38))
def ring(k, y):  # half sizes as a share of the brickwork below
    a, b = (x1 - x0) / 2 * k, (z1 - z0) / 2 * k
    return [(cx - a, y, cz - b), (cx + a, y, cz - b), (cx + a, y, cz + b), (cx - a, y, cz + b)]
profile = [(.74, ledge), (.66, top - .085), (.77, top - .055), (.77, top - .02), (.70, top - .02)]
for (ka, ya), (kb, yb) in zip(profile, profile[1:]):
    p, q = ring(ka, ya), ring(kb, yb)
    for i in range(4):
        j = (i + 1) % 4
        face(CHIM, [p[i], q[i], q[j], p[j]], rgb(0x6e675c, rng.uniform(.85, 1.1)))
a, b = (x1 - x0) / 2 * .68, (z1 - z0) / 2 * .70
bar(CHIM, cx - a, cx + a, cz - b, cz + b, top - .02, top, rgb(0x3a3337))
for zz in (cz - b * .8, cz + b * .8):
    bar(CHIM, cx - .004, cx + .004, zz - .004, zz + .004, top, top + .045, EDGE)
bar(CHIM, cx - .004, cx + .004, cz - b * .8, cz + b * .8, top + .037, top + .045, EDGE)

# --- siding from the old flat wall top up to the new undersides
GABLE = 'Gable siding'
def clipped(xa, xb, ya, yb, f):
    """The rectangle xa..xb by ya..yb, kept below the straight line f."""
    poly, out = [(xa, ya), (xb, ya), (xb, yb), (xa, yb)], []
    for i, p in enumerate(poly):
        q = poly[(i + 1) % 4]
        dp, dq = f(p[0]) - p[1], f(q[0]) - q[1]
        if dp >= 0:
            out.append(p)
        if (dp >= 0) != (dq >= 0):
            t = dp / (dp - dq)
            out.append((p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])))
    return out if len(out) > 2 else None
under = lambda f: off(f, -.075)
def gable(z, out, spans):
    for xa, xb, f in spans:
        for ya, yb, proud, tone in [(WALL_TOP - .02, 13.5, 0, CLAD), (12.85, 13.01, .015, LAP),
                                    (13.17, 13.33, .015, LAP)]:
            p = clipped(xa, xb, ya, yb, under(f))
            if p:
                face(GABLE, [(x, y, z + out * proud) for x, y in p], tone)
                if proud:
                    face(GABLE, [(xa, ya, z), (xb, ya, z), (xb, ya, z + out * proud), (xa, ya, z + out * proud)], tone)
gable(HALF_L, 1, [(-HALF_W, RIDGE, WEST), (RIDGE, NOTCH_X, EAST)])
gable(-HALF_L, -1, [(-HALF_W, RIDGE, WEST), (RIDGE, CORNER, EAST), (CORNER, HALF_W, LOWER)])
gable(NOTCH_Z - .015, 1, [(NOTCH_X, JOIN, EAST), (JOIN, HALF_W, LOWER)])
bar(GABLE, NOTCH_X - .03, NOTCH_X, NOTCH_Z, HALF_L, WALL_TOP - .02, under(EAST), CLAD)

# --- the flat wall top came through the roof along the east wall
walls = bpy.data.objects['Walls and siding']
if not walls.matrix_world.is_identity:
    raise RuntimeError('Walls and siding has been moved; its wall top cannot be fitted to the roof')
lowered = 0
for v in walls.data.vertices:
    x, y = v.co.x * C + v.co.y * S, v.co.z
    limit = under(LOWER)(x) - .005
    if x > JOIN and y > 12.6 and y > limit:
        v.co.z, lowered = limit, lowered + 1
if not lowered:
    raise RuntimeError('No east wall-top vertices found in Walls and siding')
walls.data.update()

for name in ('Roof shell', 'Standing seams', EAVES, CHIM):
    bpy.data.objects.remove(bpy.data.objects[name], do_unlink=True)
for name, g in groups.items():
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(g['v'], [], g['f'])
    mesh.update()
    col = mesh.color_attributes.new(name='Color', type='FLOAT_COLOR', domain='CORNER')
    col.data.foreach_set('color', [v for rgba in g['c'] for v in rgba])
    mesh.materials.append(paint)
    model.objects.link(bpy.data.objects.new(name, mesh))
    print(name, len(mesh.polygons), 'faces')
print('Wall-top vertices lowered:', lowered)
scene['roof_42'] = json.dumps({k: v for k, v in L.items() if k != 'lidarControl'})
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / 'authoring/cabin/cabin.blend'), compress=True)
