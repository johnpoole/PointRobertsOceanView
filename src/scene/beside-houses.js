// The two houses beside 389, north and south.
//
// Roof lines, eaves, storeys and decks are off the 2023 lidar. Siding, trim and the
// windows on the sea side are off the owner's beach photographs of 14 May 2025.
// Walls nobody photographed are drawn without windows. Cabin axes, metres MLLW.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { cabinWorld, YAW } from "./cabin-frame.js";
import { box, tint } from "./parts.js";

const COURSE_M = 0.19, OVERHANG_M = 0.45, TRIM = 0xe3e1da, GLASS = 0x43525d, WOOD = 0x8d8272;

// turn is about the house's own centre. gable is the axis the ridge runs along.
// A window is [wall, from, to, sill, head], from and to in the house's own axes.
export const HOUSES = [
  { name: "north", at: [-0.19, -15.36], turn: 0.13, siding: 0x5d6871, roof: 0x55565a,
    x: [-5.24, 5.24], z: [-4.64, 4.64], foot: 6.3, ridgeAt: -0.7, ridge: 15.8, west: 13.95, east: 14.2, gable: "z",
    windows: [["west", -3.9, -2.2, 11.3, 13.2], ["west", -1.2, -0.1, 11.9, 13.2], ["west", 1.3, 3.0, 11.3, 13.2],
      ["west", 2.7, 3.9, 8.4, 10.4], ["west", -2.6, -1.2, 8.8, 10.2],
      ["south", 2.5, 3.4, 12.1, 13.1], ["south", -3.4, -2.6, 11.9, 12.9]],
    deck: { x: [-8.35, -5.24], z: [-5.9, 5.3], floor: 11.05, rail: 12.0, wrap: { x: [-5.24, -1.9], z: [4.64, 5.75] },
      posts: [[-8.1, -5.6], [-8.1, -2.8], [-8.1, 0], [-8.1, 2.6], [-8.1, 5.0], [-5.0, 5.5], [-2.2, 5.5]], picket: true } },
  { name: "south", at: [10.95, 21.85], turn: 0, siding: 0x5f7683, roof: 0x6c7072,
    x: [-3.65, 3.65], z: [-4.35, 4.35], foot: 8.0, ridgeAt: 0, ridge: 17.6, west: 16.1, east: 16.1, gable: "x",
    lower: { x: [-6.55, -3.65], z: [-3.9, 4.35], top: 13.5 },
    windows: [["west", -3.6, -1.7, 14.0, 15.75], ["west", -0.8, 2.5, 14.0, 15.75],
      ["lower", -3.1, -0.6, 11.9, 13.1], ["lower", 0.7, 3.5, 11.9, 13.1]],
    deck: { x: [-6.75, -3.65], z: [-4.1, 4.8], floor: 13.68, rail: 14.6, posts: [], picket: false } },
];

// The underside of the roof across the gable: height at c, along the axis the
// ridge does not run.
export function eaveLine(h, c) {
  const [lo, hi] = h.gable === "z" ? h.x : h.z;
  return c < h.ridgeAt
    ? h.west + (h.ridge - h.west) * (c - lo) / (h.ridgeAt - lo)
    : h.east + (h.ridge - h.east) * (hi - c) / (hi - h.ridgeAt);
}

function house(h, parts) {
  const add = (g, color) => parts.push(tint(g, color));
  const soup = (points, color) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(points.flat()), 3));
    g.computeVertexNormals(); add(g, color);
  };
  const quad = (a, b, c, d, color) => soup([a, b, c, a, c, d], color);
  // One wall in lapped boards. at(s, y, out) is a point along it, out from its face.
  const wall = (from, to, foot, top, at) => {
    const peak = Math.max(top(from), top(to), top(Math.min(to, Math.max(from, h.ridgeAt))));
    for (let y = foot; y < peak; y += COURSE_M) {
      // Where the roof cuts this board: walk in from each end until it is under.
      const next = Math.min(y + COURSE_M, peak), span = (level) => {
        let a = from, b = to;
        while (a < b && top(a) < level - 1e-6) a += 0.02;
        while (b > a && top(b) < level - 1e-6) b -= 0.02;
        return [a, b];
      };
      const [a0, b0] = span(y), [a1, b1] = span(next);
      if (b0 - a0 < 0.03) continue;
      quad(at(a0, y, 0.03), at(b0, y, 0.03), at(b1, next, 0.005), at(a1, next, 0.005), h.siding);
      quad(at(a0, y, 0), at(b0, y, 0), at(b0, y, 0.03), at(a0, y, 0.03), h.siding);
    }
  };
  const level = (v) => () => v;
  const [x0, x1] = h.x, [z0, z1] = h.z, line = (c) => eaveLine(h, c) - 0.05;
  const faces = {
    west: (s, y, o) => [x0 - o, y, s], east: (s, y, o) => [x1 + o, y, s],
    north: (s, y, o) => [s, y, z0 - o], south: (s, y, o) => [s, y, z1 + o],
    lower: (s, y, o) => [(h.lower ? h.lower.x[0] : x0) - o, y, s],
  };
  const gabled = h.gable === "z" ? ["north", "south"] : ["west", "east"];
  for (const side of ["west", "east", "north", "south"]) {
    const [a, b] = side === "west" || side === "east" ? h.z : h.x;
    wall(a, b, h.foot, gabled.includes(side) ? line : level((side === "west" || side === "north" ? h.west : h.east) - 0.05), faces[side]);
  }
  if (h.lower) {
    const l = h.lower;
    wall(l.z[0], l.z[1], h.foot, level(l.top), faces.lower);
    wall(l.x[0], l.x[1], h.foot, level(l.top), (s, y, o) => [s, y, l.z[0] - o]);
    wall(l.x[0], l.x[1], h.foot, level(l.top), (s, y, o) => [s, y, l.z[1] + o]);
    for (const z of l.z) parts.push(box(0.14, 0.14, l.top - h.foot, l.x[0], h.foot, z, TRIM));
    parts.push(box(0.1, l.z[1] - l.z[0] + 0.2, 0.28, l.x[0] - 0.06, l.top - 0.22, (l.z[0] + l.z[1]) / 2, TRIM));
  }

  // Two slopes with a thickness, past the walls on every side, and a white barge board.
  const [lo, hi] = h.gable === "z" ? h.x : h.z, [end0, end1] = h.gable === "z" ? h.z : h.x;
  const p = (c, e, y) => (h.gable === "z" ? [c, y, e] : [e, y, c]);
  for (const [edge, out] of [[lo, -1], [hi, 1]]) {
    const wallTop = eaveLine(h, edge), pitch = (h.ridge - wallTop) / Math.abs(h.ridgeAt - edge);
    const c = edge + out * OVERHANG_M, y = wallTop - pitch * OVERHANG_M;
    const e0 = end0 - OVERHANG_M, e1 = end1 + OVERHANG_M, t = 0.14;
    quad(p(h.ridgeAt, e0, h.ridge + t), p(h.ridgeAt, e1, h.ridge + t), p(c, e1, y + t), p(c, e0, y + t), h.roof);
    quad(p(h.ridgeAt, e0, h.ridge), p(h.ridgeAt, e1, h.ridge), p(c, e1, y), p(c, e0, y), TRIM);
    quad(p(c, e0, y - 0.05), p(c, e1, y - 0.05), p(c, e1, y + t), p(c, e0, y + t), TRIM);
    for (const e of [e0, e1]) quad(p(h.ridgeAt, e, h.ridge - 0.06), p(c, e, y - 0.06), p(c, e, y + t), p(h.ridgeAt, e, h.ridge + t), TRIM);
  }

  for (const [side, a, b, sill, head] of h.windows) {
    const f = faces[side], frame = 0.1;
    quad(f(a - frame, sill - frame, 0.05), f(b + frame, sill - frame, 0.05), f(b + frame, head + frame, 0.05), f(a - frame, head + frame, 0.05), TRIM);
    const panes = Math.max(1, Math.round((b - a) / 0.9)), w = (b - a) / panes;
    for (let i = 0; i < panes; i++) quad(f(a + i * w + 0.03, sill, 0.07), f(a + (i + 1) * w - 0.03, sill, 0.07),
      f(a + (i + 1) * w - 0.03, head, 0.07), f(a + i * w + 0.03, head, 0.07), GLASS);
  }

  const d = h.deck, floors = [{ x: d.x, z: d.z }].concat(d.wrap ? [d.wrap] : []);
  for (const f of floors) parts.push(box(f.x[1] - f.x[0], f.z[1] - f.z[0], 0.28, (f.x[0] + f.x[1]) / 2, d.floor - 0.28, (f.z[0] + f.z[1]) / 2, WOOD));
  for (const [x, z] of d.posts) parts.push(box(0.15, 0.15, d.floor - 5.6, x, 5.5, z, 0x776d5f));
  const rail = (ax, az, bx, bz) => {
    const run = Math.hypot(bx - ax, bz - az), alongX = Math.abs(bx - ax) > Math.abs(bz - az);
    const bar = (y, tall, thick) => parts.push(box(alongX ? run : thick, alongX ? thick : run, tall, (ax + bx) / 2, y, (az + bz) / 2, WOOD));
    bar(d.rail - 0.06, 0.06, 0.12); bar(d.floor + 0.1, 0.07, 0.05);
    if (!d.picket) for (let y = d.floor + 0.32; y < d.rail - 0.1; y += 0.2) bar(y, 0.03, 0.03);
    const step = d.picket ? 0.19 : 1.45, n = Math.max(1, Math.round(run / step));
    for (let i = 0; i <= n; i++) {
      const post = !d.picket || i % 8 === 0, w = post ? 0.1 : 0.07;
      parts.push(box(alongX || post ? w : 0.03, alongX && !post ? 0.03 : w, d.rail - d.floor, ax + (bx - ax) * i / n, d.floor, az + (bz - az) * i / n, WOOD));
    }
  };
  rail(d.x[0], d.z[0], d.x[0], d.z[1]); rail(d.x[0], d.z[0], d.x[1], d.z[0]);
  if (d.wrap) {
    rail(d.x[0], d.z[1], d.x[1], d.z[1]);
    rail(d.wrap.x[0], d.wrap.z[1], d.wrap.x[1], d.wrap.z[1]); rail(d.wrap.x[1], d.wrap.z[0], d.wrap.x[1], d.wrap.z[1]);
  } else rail(d.x[0], d.z[1], d.x[1], d.z[1]);
}

export function buildBesideHouses(scene) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
  const group = new THREE.Group(); group.name = "beside-houses";
  for (const h of HOUSES) {
    const parts = []; house(h, parts);
    const geometry = mergeGeometries(parts, false);
    if (!geometry) throw new Error(`buildBesideHouses: the parts of the ${h.name} house do not carry the same attributes, so they could not be merged.`);
    parts.forEach(p => p.dispose());
    const mesh = new THREE.Mesh(geometry, material), at = cabinWorld(...h.at);
    mesh.name = `${h.name}-house`; mesh.position.set(at.x, 0, at.z); mesh.rotation.y = YAW - h.turn;
    group.add(mesh);
  }
  scene.add(group);
  return group;
}
