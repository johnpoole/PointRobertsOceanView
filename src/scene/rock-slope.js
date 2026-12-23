// The rock in front of 389: broken concrete with cobbles set in it, the steps up
// through it from the beach, the old poured wall behind it, and the large stones
// at either end. Laid out in lot-plan.js.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { cabinWorld, YAW } from "./cabin-frame.js";
import { BOULDERS, LOW_WALL, ROCK, riprap } from "./lot-plan.js";
import { box, pick, seeded, tint } from "./parts.js";
import { dressSurface } from "./detail.js";

const STONES = [0x858d94, 0xb7b3a8, 0xa89c8a, 0x7b8284, 0xbcb8ad, 0x9a8f80, 0x727b80, 0x8f9390];
const STONE_COUNT = 380;
const GRID_M = 0.13;

function hash(i, j) {
  let h = Math.imul(i, 73856093) ^ Math.imul(j, 19349663);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}
function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j;
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v)
    + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}

// How far the broken concrete stands over the ground, in slabs with ragged edges.
export function rockRelief(x, z) {
  const inset = Math.min(x - ROCK.west, ROCK.east - x, z - ROCK.north, ROCK.south - z);
  const gap = Math.min(Math.abs(z - ROCK.steps.north), Math.abs(z - ROCK.steps.south));
  const inGap = z > ROCK.steps.north && z < ROCK.steps.south && x < ROCK.steps.head + 0.2;
  const edge = Math.min(1, Math.max(0, inset / 0.55));
  const slab = Math.floor(noise(x * 1.4 + 9, z * 0.55) * 5) / 5;
  const rough = noise(x * 3.1, z * 2.7) * 0.12 + noise(x * 7.3, z * 6.9) * 0.07;
  return inGap ? -0.35 : (0.05 + slab * 0.3 + rough) * edge * Math.min(1, 0.4 + gap) - 0.12 * (1 - edge);
}

// A stone: an icosahedron cut once and pushed about, so no two are the same.
// detail 0 is left uncut and faceted, for quarried rock.
export function stoneAt(rx, ry, rz, seed, detail = 1) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    // The same corner is in several triangles, so the push is read off where it is.
    const k = 0.84 + 0.3 * noise(v.x * 1.7 + seed * 13.1, v.y * 1.9 + v.z * 1.3 + seed * 7.7);
    p.setXYZ(i, v.x * k * rx, v.y * k * ry, v.z * k * rz);
  }
  if (!detail) g.computeVertexNormals();
  return g;
}

export function buildRockSlope(scene, groundAt) {
  const parts = [], rand = seeded(20190112);
  // Everything is laid out in the cabin's axes and turned once at the end.
  const put = (g, x, y, z, color, turn = 0) => {
    g.rotateY(turn); g.translate(x, y, z); parts.push(tint(g, color));
  };

  const cols = Math.round((ROCK.east - ROCK.west) / GRID_M), rows = Math.round((ROCK.south - ROCK.north) / GRID_M);
  const at = (i, j) => {
    const x = ROCK.west + i * GRID_M + (hash(i, j) - 0.5) * 0.07;
    const z = ROCK.north + j * GRID_M + (hash(j, i + 77) - 0.5) * 0.07;
    return [x, groundAt(x, z) + rockRelief(x, z), z];
  };
  const pos = [], col = [], c = new THREE.Color();
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const a = at(i, j), b = at(i + 1, j), d = at(i, j + 1), e = at(i + 1, j + 1);
    const shade = 0.82 + 0.3 * noise(a[0] * 1.9, a[2] * 1.3) + 0.12 * (hash(i, j + 500) - 0.5);
    c.setHex(0xa8a297).multiplyScalar(shade);
    for (const p of [a, d, b, b, d, e]) { pos.push(...p); col.push(c.r, c.g, c.b); }
  }
  const sheet = new THREE.BufferGeometry();
  sheet.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3));
  sheet.setAttribute("color", new THREE.BufferAttribute(new Float32Array(col), 3));
  sheet.computeVertexNormals();
  parts.push(sheet);

  let set = 0;
  for (let n = 0; set < STONE_COUNT; n++) {
    if (n > STONE_COUNT * 20) throw new Error(`buildRockSlope: only ${set} of ${STONE_COUNT} stones found a place on the slope.`);
    const x = ROCK.west + 0.15 + rand() * (ROCK.east - ROCK.west - 0.5), z = ROCK.north + 0.2 + rand() * (ROCK.south - ROCK.north - 0.4);
    const size = 0.07 + 0.2 * rand() * rand() + (rand() < 0.06 ? 0.14 : 0);
    const turn = rand() * Math.PI * 2, color = pick(STONES, rand);
    if (z > ROCK.steps.north - 0.25 && z < ROCK.steps.south + 0.25) continue;
    // The middle of the slope is mostly bare concrete. The two ends are cobble.
    if (z > -1.5 && z < 4.6 && rand() < 0.7) continue;
    const y = groundAt(x, z) + rockRelief(x, z);
    put(stoneAt(size * 1.25, size * 0.75, size, n), x, y - size * 0.12, z, color, turn);
    set++;
  }
  BOULDERS.forEach(([x, z, rx, rz, ry, y, color], i) => put(stoneAt(rx, ry, rz, 900 + i), x, y, z, color));
  riprap(groundAt).forEach(([x, z, rx, rz, ry, y, color], i) => {
    const g = stoneAt(rx, ry, rz, 950 + i, 0);
    g.rotateZ((rand() - 0.5) * 0.7);
    put(g, x, y, z, color, rand() * Math.PI * 2);
  });

  const s = ROCK.steps, tread = (s.head - s.foot) / s.count;
  for (let i = 0; i < s.count; i++) {
    const top = s.low + (s.high - s.low) * (i + 1) / s.count;
    put(box(tread + 0.08, s.south - s.north - 0.06, 0.6, 0, 0, 0, 0x99948a),
      s.foot + (i + 0.5) * tread, top - 0.6, (s.north + s.south) / 2, i % 2 ? 0x99948a : 0x908b81);
  }
  for (const [i, [z0, z1, x, foot, top]] of LOW_WALL.entries()) {
    put(box(0.3, z1 - z0, top - foot, 0, 0, 0, 0x8d8a80), x, foot, (z0 + z1) / 2,
      [0x8d8a80, 0x827f75, 0x99917c][i], (i - 1) * 0.025);
  }

  const geometry = mergeGeometries(parts, false);
  if (!geometry) throw new Error("buildRockSlope: the rock, stones and steps do not carry the same attributes, so they could not be merged.");
  parts.forEach(p => p.dispose());
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97, metalness: 0, side: THREE.DoubleSide });
  dressSurface(material, { detail: { depth: 0.2, lean: 0.6 } });
  const mesh = new THREE.Mesh(geometry, material), o = cabinWorld(0, 0);
  mesh.name = "rock-slope"; mesh.position.set(o.x, 0, o.z); mesh.rotation.y = YAW;
  scene.add(mesh);
  return { mesh, stones: set };
}
