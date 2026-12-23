// What stands round 389, checked against the house, the map and the deck it was
// laid out from.
//
// Run:
//     node src/scene/test-lot-plan.mjs

import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath, pathToFileURL } from "node:url";

globalThis.location = { protocol: "http:", host: "localhost" };
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, "..", "..");
const STUB = pathToFileURL(path.join(HERE, "test-three-stub.mjs")).href;
const rewritten = new Map();
function asDataUrl(file) {
  const abs = path.resolve(file);
  if (rewritten.has(abs)) return rewritten.get(abs);
  const src = fs.readFileSync(abs, "utf8").replace(/from\s+"([^"]+)"/g, (whole, spec) => {
    if (spec === "three" || spec.startsWith("three/")) return `from "${STUB}"`;
    if (spec.startsWith(".")) return `from "${asDataUrl(path.resolve(path.dirname(abs), spec))}"`;
    throw new Error(`test-lot-plan: ${path.basename(abs)} imports "${spec}", which is neither three nor a file beside it.`);
  });
  const url = "data:text/javascript;base64," + Buffer.from(src, "utf8").toString("base64");
  rewritten.set(abs, url);
  return url;
}
const load = (name) => import(asDataUrl(path.join(HERE, name)));
const read = (name) => JSON.parse(fs.readFileSync(path.join(ROOT, name), "utf8"));

const { cabinLocal, cabinWorld } = await load("cabin-frame.js");
const { toWorld } = await load("../geo.js");
const plan = await load("lot-plan.js");
const { firCrownGeometry, leafClumpGeometry } = await load("foliage.js");
const { upperDeckStand } = await load("cabin.js");

const inside = (x, z, polygon) => {
  let hit = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, az] = polygon[j], [bx, bz] = polygon[i];
    if ((az > z) !== (bz > z) && x < ax + (z - az) * (bx - ax) / (bz - az)) hit = !hit;
  }
  return hit;
};

// The deck view stands on boards, off the furniture, with the trunk out of the way.
{
  const layout = read("authoring/cabin/upper-deck-layout.json");
  const s = upperDeckStand(), at = cabinLocal(s.x, s.z);
  assert.ok(layout.polygons.some(p => inside(at.x, at.z, p)),
    `the deck view stands at ${at.x.toFixed(2)}, ${at.z.toFixed(2)}, which is not on any deck board`);
  const { table, chairs, chairReach } = layout.furniture;
  for (const [what, [cx, cz], reach] of [["table", table.centre, table.radius],
    ...chairs.map(c => ["chair", c.centre, chairReach])]) {
    for (let a = 0; a < 8; a++) {
      const x = cx + reach * Math.cos(a * Math.PI / 4), z = cz + reach * Math.sin(a * Math.PI / 4);
      assert.ok(layout.polygons.some(p => inside(x, z, p)), `the deck ${what} at ${cx}, ${cz} reaches past the boards`);
    }
    assert.ok(Math.hypot(at.x - cx, at.z - cz) > reach + 0.4, `the deck view stands in the ${what}`);
  }
  const { x, z, radiusEnvelope } = layout.tree;
  const from = cabinWorld(at.x, at.z), to = cabinLocal(from.x - 1, from.z);
  const wx = to.x - at.x, wz = to.z - at.z, dx = x - at.x, dz = z - at.z;
  assert.ok(Math.hypot(dx, dz) > radiusEnvelope + 0.5, "the deck view stands against the trunk");
  const off = Math.acos((dx * wx + dz * wz) / Math.hypot(dx, dz)) * 180 / Math.PI;
  assert.ok(off > 35, `the trunk is ${off.toFixed(0)} degrees off the view west, and stands in it`);
}

// The three buildings on the map that are modelled instead, and nothing else.
{
  const { buildings } = read("assets/osm/features.json");
  const taken = buildings.filter(b => plan.isBesideHouse(b.coords.map(([lat, lon]) => toWorld(lat, lon))));
  assert.equal(taken.length, 3, `${taken.length} buildings on the map are left out for the two houses and their deck`);
  assert.ok(taken.every(b => !b.home && !b.name));
}

// Plants keep off everything somebody walks on, whatever the ground does there.
{
  const glb = fs.readFileSync(path.join(ROOT, "assets/site/389-cabin.glb"));
  const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString("utf8"));
  const surfaces = JSON.parse([...json.nodes, ...json.scenes].find(n => n.extras?.terrain).extras.terrain);
  assert.ok(surfaces.length > 100, `only ${surfaces.length} walking surfaces were read out of the cabin model`);
  for (const level of [6, 9, 13]) {
    const plants = plan.plantings(() => level, surfaces);
    assert.ok(plants.length > 1500, `${plants.length} plants on ground at ${level} m`);
    for (const p of plants) {
      const w = cabinWorld(p.x, p.z);
      const on = surfaces.find(s => p.y + p.height > s.ceiling && inside(w.x, w.z, s.polygon));
      assert.ok(!on, `a ${p.kind} at ${p.x.toFixed(2)}, ${p.z.toFixed(2)} comes up through a floor at ${on?.ceiling}`);
      assert.ok(!plan.BARE.some(([a, b, c, d]) => p.x > a && p.x < b && p.z > c && p.z < d));
    }
  }
  assert.equal(plan.plantings(() => 3, surfaces).length, 0, "nothing grows on the beach");
}

// The steps up from the beach are clear, and the rock stays off the storage door.
{
  const s = plan.ROCK.steps;
  for (const [x, z, , rz] of plan.BOULDERS) {
    assert.ok(z + rz < s.north + 0.05 || z - rz > s.south, `a boulder at ${x}, ${z} lies on the beach steps`);
  }
  for (const b of read("assets/site/389-boulders.json").boulders) {
    const w = toWorld(b.lat, b.lon), p = cabinLocal(w.x, w.z), r = b.radius_m;
    assert.ok(!(p.x + r > s.foot && p.x - r < s.head && p.z + r > s.north && p.z - r < s.south),
      `a measured boulder at ${p.x.toFixed(2)}, ${p.z.toFixed(2)} lies on the beach steps. See removed_note in assets/site/389-boulders.json.`);
  }
  assert.ok(plan.LOW_WALL.every(([, z1]) => z1 < 4.2) && plan.ROCK.east < -5.7);
  for (const [, z] of plan.riprap((x) => 3 + (x + 14) * 0.3)) assert.ok(z < plan.ROCK.north, "riprap in front of 389");
}

// No measured trunk comes up through the roof.
{
  for (const t of read("assets/site/389-trees.json").trees) {
    const w = toWorld(t.lat, t.lon), p = cabinLocal(w.x, w.z);
    if (t.id === "cabin-deck-tree") continue;
    assert.ok(!(Math.abs(p.x) < 4.9 && p.z > -4.8 && p.z < 4.8),
      `a tree stands at ${p.x.toFixed(2)}, ${p.z.toFixed(2)} in the cabin's axes, through the roof`);
  }
}

// The fir fills the unit tree it is scaled from, and leaves point off their plant.
{
  const g = firCrownGeometry({ base: 0.22, seed: 389 }), p = g.attributes.position.array;
  let out = 0, lo = 9, hi = -9;
  for (let i = 0; i < p.length; i += 3) {
    out = Math.max(out, Math.hypot(p[i], p[i + 2])); lo = Math.min(lo, p[i + 1]); hi = Math.max(hi, p[i + 1]);
  }
  assert.ok(out > 0.85 && out < 1.1, `the crown reaches ${out.toFixed(2)} of its measured radius`);
  assert.ok(lo > 0.12 && hi <= 1.0001, `the crown runs ${lo.toFixed(2)} to ${hi.toFixed(2)} of the height`);
  assert.ok(p.length / 9 < 1500, `${p.length / 9} triangles to a fir`);
  const n = leafClumpGeometry({ leaves: 40, size: 0.2, seed: 1 }).attributes.normal.array;
  for (let i = 0; i < n.length; i += 3) assert.ok(Math.abs(Math.hypot(n[i], n[i + 1], n[i + 2]) - 1) < 1e-4);
}

console.log("lot plan: ok");
