// What lies round 389 between the beach and the trees, laid out in the cabin's
// own axes (cabin-frame.js). Numbers only, so a test can check them without a page.
//
// Read off the owner's beach photographs of 14 May 2025 and 8 August 2026 and the
// 2023 lidar. Where the rock slope starts and stops, the beach steps and the large
// boulders are measured off those. Which plant stands where is not: the kinds and
// the parts of the bank they grow on are the photographs', the single plants are
// scattered.
import { cabinLocal } from "./cabin-frame.js";
import { seeded } from "./parts.js";

// The broken concrete and cobble running down to the beach, and the steps through it.
export const ROCK = { west: -10.9, east: -7.5, north: -4.4, south: 11.0,
  steps: { north: 4.8, south: 5.8, foot: -10.1, head: -8.1, count: 5, low: 3.7, high: 5.05 } };

// x, z, how far it reaches along x, z and up, where its middle stands, colour.
export const BOULDERS = [
  [-9.05, -5.7, 0.95, 1.25, 1.25, 4.65, 0x565d66],   // the slab-sided grey one
  [-9.9, -3.7, 0.75, 0.7, 0.55, 3.8, 0xa39d92],
  [-9.65, 4.25, 0.55, 0.5, 0.5, 4.0, 0x626a72],      // beside the steps
  [-10.7, 9.9, 0.6, 1.05, 0.45, 3.35, 0xb9b8b3],     // the pale one at the foot
  [-8.6, -2.4, 0.4, 0.45, 0.35, 5.0, 0x8b8f92],
  [-7.6, -1.6, 0.55, 1.1, 0.2, 5.1, 0xa19c90],       // a fallen slab
];

// The angular rock stacked in front of the house to the north, as BOULDERS. It
// stands where the beach meets the bank, which is where the ground passes 3.9 m.
export function riprap(groundAt) {
  const rand = seeded(389), out = [];
  for (let row = 0; row < 3; row++) {
    for (let z = -7.6 - row * 0.45; z > -22; z -= 1.0 + rand() * 0.35) {
      let foot = -16;
      while (foot < -8 && groundAt(foot, z) < 3.9) foot += 0.1;
      out.push([foot + 0.1 + row * 0.5 + rand() * 0.2, z, 0.8 + rand() * 0.2,
        0.8 + rand() * 0.25, 0.55 + rand() * 0.15, 3.85 + row * 0.62 + rand() * 0.1,
        [0x7d8488, 0x8b908f, 0x70787c, 0x979b98][Math.floor(rand() * 4)]]);
    }
  }
  return out;
}

// The old poured wall behind the rock, cracked into lengths: z from, z to, x, foot, top.
export const LOW_WALL = [
  [-0.6, 0.7, -6.62, 4.7, 5.62], [0.72, 2.1, -6.5, 4.7, 5.82], [2.13, 3.35, -6.4, 4.7, 5.9]];

const within = (x, z, [x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1;

// Where nothing grows whatever the height says: the house and its walkway, the
// uphill flight, the neighbours' houses, the stump and the south stairs.
export const BARE = [
  [-3.4, 6.05, -4.4, 3.5], [-5.45, 3.3, -3.6, 3.4], [2.0, 6.4, 3.3, 9.1],
  [4.3, 14.6, 3.6, 7.1], [-3.45, 2.2, 7.1, 8.9], [5.3, 6.8, 2.1, 3.9],
  [-5.6, 6.4, -21.6, -9.6], [4.2, 15.2, 17.3, 26.8],
  [-11.2, -7.5, -4.6, 11.2]];

// Edges of the ground the lot colours, and how far the colour takes to fade out.
export const GROUND = { west: -8.2, east: 14, north: -24, south: 31, fade: 2.5 };
// North of the rock slope the bank comes down behind the riprap, further out.
const westEdge = (z) => (z < ROCK.north ? GROUND.west - 1.2 : GROUND.west);

// How much of the lot's own ground shows at a point, 0 to 1, and whether that
// ground is the concrete behind the rock or the planted bank.
export function lotGround(x, z, y) {
  const g = GROUND;
  const edge = Math.min(g.east - x, z - g.north, g.south - z);
  const share = Math.min(1, Math.max(0, edge / g.fade), Math.max(0, (x - westEdge(z)) / 0.8));
  const climb = Math.min(1, Math.max(0, (y - 4.4) / 0.4));
  if (x < -6.5 && z > ROCK.north && z < ROCK.south && y > 3.6) return { kind: "rock", share: 1 };
  return { kind: "bank", share: share * climb };
}

const KINDS = {
  horsetail: { step: 0.36, height: [0.4, 0.75] },
  grass: { step: 0.36, height: [0.3, 0.6] },
  ivy: { step: 0.62, height: [0.22, 0.38] },
  bramble: { step: 0.8, height: [0.6, 1.15] },
  bush: { step: 1.5, height: [1.2, 2.1] },
  mallow: { step: 0.75, height: [0.55, 0.85] },
};

// Which plant grows here, by the part of the bank. patch is 0 to 1 and slow.
function kindAt(x, z, patch) {
  if (x > 6) return patch > 0.62 ? "bramble" : patch > 0.3 ? "ivy" : "grass";
  if (z < -4.4) return x < -5.5 && patch < 0.35 ? "horsetail" : "bramble";
  if (z > 11.5) return patch > 0.55 ? "bush" : patch > 0.2 ? "bramble" : "horsetail";
  if (x < -5.4) return patch > 0.82 ? "bramble" : patch > 0.42 ? "horsetail" : "grass";
  return patch > 0.88 ? "bramble" : patch > 0.7 ? "mallow" : patch > 0.18 ? "horsetail" : "grass";
}

function insidePolygon(x, z, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, az] = polygon[j], [bx, bz] = polygon[i];
    if ((az > z) !== (bz > z) && x < ax + (z - az) * (bx - ax) / (bz - az)) inside = !inside;
  }
  return inside;
}

// Every plant on the bank. groundAt(x, z) is the drawn ground in cabin axes.
// surfaces are the house's walking surfaces, { polygon, ceiling } in world metres:
// a plant that would come up through one is left out.
export function plantings(groundAt, surfaces) {
  const rand = seeded(20261223), out = [];
  const local = surfaces.map(({ polygon, ceiling }) => {
    const p = polygon.map(([x, z]) => { const q = cabinLocal(x, z); return [q.x, q.z]; });
    return { p, ceiling, box: [Math.min(...p.map(q => q[0])) - 0.5, Math.max(...p.map(q => q[0])) + 0.5,
      Math.min(...p.map(q => q[1])) - 0.5, Math.max(...p.map(q => q[1])) + 0.5] };
  });
  const patch = (x, z) => 0.5 + 0.25 * Math.sin(x * 1.1 + 1.7 * Math.sin(z * 0.7))
    + 0.25 * Math.sin(z * 1.3 + 1.3 * Math.sin(x * 0.9 + 2));
  const g = GROUND, cell = 0.36;
  const last = new Map();          // the wider kinds keep their own spacing
  for (let x = westEdge(-Infinity) + 0.3; x < g.east - 0.6; x += cell) {
    for (let z = g.north + 0.6; z < g.south - 0.6; z += cell) {
      const px = x + rand() * cell, pz = z + rand() * cell, turn = rand(), tall = rand(), tint = rand();
      if (BARE.some(b => within(px, pz, b))) continue;
      const y = groundAt(px, pz);
      if (px < westEdge(pz) + 0.3 || y < 4.6) continue;
      const kind = kindAt(px, pz, patch(px, pz)), k = KINDS[kind];
      if (k.step > cell) {
        const key = `${kind}:${Math.floor(px / k.step)}:${Math.floor(pz / k.step)}`;
        if (last.has(key)) continue;
        last.set(key, true);
      }
      const height = k.height[0] + (k.height[1] - k.height[0]) * tall;
      const reach = Math.min(0.45, height * 0.6);
      const hit = local.some(s => within(px, pz, s.box) && y + height > s.ceiling - 0.05
        && [[0, 0], [reach, 0], [-reach, 0], [0, reach], [0, -reach]]
          .some(([dx, dz]) => insidePolygon(px + dx, pz + dz, s.p)));
      if (hit) continue;
      out.push({ kind, x: px, z: pz, y, height, turn: turn * Math.PI * 2, tint });
    }
  }
  return out;
}

// The two houses beside 389, whose footprints on the map are replaced by the
// modelled ones. Centres of those footprints in cabin axes.
const REPLACED = [[-0.19, -15.36], [-7.14, -15.97], [6.49, 22.48]];
export function isBesideHouse(coordsWorld) {
  // The map closes its rings by repeating the first corner, which is one corner.
  const first = coordsWorld[0], last = coordsWorld[coordsWorld.length - 1];
  const corners = first.x === last.x && first.z === last.z ? coordsWorld.slice(1) : coordsWorld;
  const n = corners.length;
  const c = corners.reduce((s, p) => { const q = cabinLocal(p.x, p.z); return [s[0] + q.x / n, s[1] + q.z / n]; }, [0, 0]);
  return REPLACED.some(([x, z]) => Math.hypot(c[0] - x, c[1] - z) < 0.6);
}
