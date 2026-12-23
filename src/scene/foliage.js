// Leaves, blades and fronds, shared by the trees, the shrubs and the bank.
//
// Every shape here is loose triangles with its own normals. The normals point
// out of the plant and not off the triangle, so a clump is lit as one soft thing
// and not as a heap of cards.
import * as THREE from "three";
import { seeded } from "./parts.js";

class Leaves {
  constructor() { this.pos = []; this.nor = []; this.col = []; }
  tri(a, b, c, n, shades) {
    [a, b, c].forEach((p, i) => {
      this.pos.push(...p); this.nor.push(...n);
      this.col.push(shades[i], shades[i], shades[i]);
    });
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(this.nor), 3));
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(this.col), 3));
    return g;
  }
}

const unit = (x, y, z) => {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};

// One tuft a metre tall and about a metre across. blades arch over by droop.
export function tuftGeometry({ blades, width, spread, droop, seed }) {
  const rand = seeded(seed), out = new Leaves();
  for (let i = 0; i < blades; i++) {
    const a = (i / blades + rand() * 0.12) * Math.PI * 2;
    const reach = spread * (0.35 + rand() * 0.65), tall = 0.65 + rand() * 0.35;
    const cx = Math.cos(a), cz = Math.sin(a), w = width * (0.7 + rand() * 0.6);
    const root = 0.08 * rand();
    const at = (t) => [cx * (root + reach * t * t), tall * (t - droop * t * t * t) / (1 - droop * 0.6),
                       cz * (root + reach * t * t)];
    const side = (p, k) => [p[0] - cz * k, p[1], p[2] + cx * k];
    const p0 = at(0), p1 = at(0.55), p2 = at(1), n = unit(cx * 0.5, 1, cz * 0.5);
    p0[1] = -0.12;
    out.tri(side(p0, w), side(p0, -w), side(p1, w * 0.8), n, [0.3, 0.3, 0.8]);
    out.tri(side(p1, w * 0.8), side(p0, -w), side(p1, -w * 0.8), n, [0.8, 0.3, 0.8]);
    out.tri(side(p1, w * 0.8), side(p1, -w * 0.8), p2, n, [0.8, 0.8, 1.15]);
  }
  return out.geometry();
}

// A leafy mass: a dark core, and leaves standing off it. Radius one across the
// ground and one up, its middle on y = 0, so half of it can be buried.
export function leafClumpGeometry({ leaves, size, seed }) {
  const rand = seeded(seed), out = new Leaves();
  const core = [[0, 0.78, 0]];
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * Math.PI * 2;
    core.push([Math.cos(a) * 0.76, -0.15, Math.sin(a) * 0.76]);
  }
  for (let j = 1; j <= 6; j++) {
    const b = core[j], c = core[(j % 6) + 1];
    out.tri(core[0], c, b, unit(b[0] + c[0], 1, b[2] + c[2]), [0.42, 0.25, 0.25]);
  }
  for (let i = 0; i < leaves; i++) {
    const y = -0.15 + 1.1 * ((i + 0.5) / leaves), a = i * 2.39996 + rand() * 0.5;
    const r = Math.sqrt(Math.max(0, 1 - Math.min(1, y) ** 2)), k = 0.78 + rand() * 0.24;
    const p = [Math.cos(a) * r * k, Math.min(1, y) * k, Math.sin(a) * r * k];
    const n = unit(p[0], p[1] + 0.45, p[2]);
    // Two directions across the leaf, turned at random about its normal.
    const t = unit(-p[2] + rand() - 0.5, rand() - 0.5, p[0] + rand() - 0.5);
    const b = unit(n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]);
    const s = size * (0.7 + rand() * 0.7), shade = 0.55 + 0.45 * Math.max(0, y) + rand() * 0.25;
    const off = (u, v) => p.map((q, j) => q + t[j] * u * s + b[j] * v * s + n[j] * u * s * 0.25);
    const tip = off(1, 0), l = off(0, 0.5), q = off(0, -0.5), root = off(-0.8, 0);
    out.tri(tip, l, q, n, [shade * 1.15, shade, shade]);
    out.tri(l, root, q, n, [shade, shade * 0.7, shade]);
  }
  return out.geometry();
}

// One flat spray of fir, along +x from the origin, a metre long and drooping.
function frond(out, from, dir, length, width, droop, shade) {
  const [dx, dy, dz] = dir, flat = Math.hypot(dx, dz) || 1, px = -dz / flat, pz = dx / flat;
  const steps = 4, n = unit(dx * 0.35, 1, dz * 0.35);
  const mid = (t) => [from[0] + dx * length * t, from[1] + dy * length * t - droop * t * t,
                      from[2] + dz * length * t];
  for (let i = 0; i < steps; i++) {
    const t0 = 0.12 + 0.88 * (i / steps), t1 = 0.12 + 0.88 * ((i + 1.35) / steps);
    const w = width * Math.sin(Math.PI * (0.25 + 0.6 * (i / steps)));
    const a = mid(t0), b = mid(Math.min(1, t1)), c = mid(Math.min(1, t0 + 0.12));
    for (const s of [1, -1]) {
      const edge = [c[0] + px * w * s, c[1] - w * 0.25, c[2] + pz * w * s];
      out.tri(a, b, edge, n, [shade * 0.55, shade * 0.95, shade * 1.1]);
    }
  }
}

// The crown of a Douglas fir in the unit tree trees.js uses: base at y = base,
// tip at y = 1, one metre at its widest.
export function firCrownGeometry({ base, seed }) {
  const rand = seeded(seed), out = new Leaves(), whorls = 17;
  for (let k = 0; k < whorls; k++) {
    const t = (k + rand() * 0.5) / whorls, y = base + (1 - base) * t;
    const reach = Math.min(1, 0.62 + t * 2.4) * Math.pow(1 - t, 0.72);
    const n = t > 0.8 ? 5 : 7;
    for (let i = 0; i < n; i++) {
      if (rand() < 0.12) continue;     // a gap is what makes it a fir and not a cone
      const a = (i / n + k * 0.31 + rand() * 0.07) * Math.PI * 2;
      const length = Math.max(0.1, reach * (0.62 + rand() * 0.38));
      const shade = 0.72 + rand() * 0.42;
      const from = [0, y, 0], dir = [Math.cos(a), 0, Math.sin(a)];
      const droop = 0.022 + 0.03 * (1 - t);
      frond(out, from, dir, length, 0.2 + 0.1 * rand(), droop, shade);
      // The twigs hanging under it, so the crown has a depth from the side.
      const m = [dir[0] * length * 0.55, y - droop * 0.3, dir[2] * length * 0.55];
      const e = [dir[0] * length * 0.98, y - droop, dir[2] * length * 0.98];
      const low = [dir[0] * length * 0.7, y - droop - 0.03, dir[2] * length * 0.7];
      out.tri(m, e, low, unit(dir[0], 0.7, dir[2]), [shade * 0.6, shade, shade * 0.8]);
    }
  }
  out.tri([0.05, 0.93, 0], [-0.03, 0.93, 0.05], [0, 1, 0], [0, 1, 0], [0.9, 0.9, 1.1]);
  out.tri([-0.03, 0.93, 0.05], [-0.03, 0.93, -0.05], [0, 1, 0], [0, 1, 0], [0.9, 0.9, 1.1]);
  return out.geometry();
}

// Sprays filling one clump of a branch: at its place, about its measured size.
export function firSprays(clumps, perClump, seed) {
  const rand = seeded(seed), out = new Leaves();
  for (const c of clumps) {
    for (let i = 0; i < perClump; i++) {
      const a = i * 2.39996 + rand(), r = Math.sqrt((i + 0.5) / perClump);
      const h = (rand() - 0.5) * 1.5;
      const from = [c.at[0] + Math.cos(a) * r * c.scale[0] * 0.8, c.at[1] + h * c.scale[1],
                    c.at[2] + Math.sin(a) * r * c.scale[2] * 0.8];
      const out3 = unit(Math.cos(a), 0.15 + h * 0.2, Math.sin(a));
      const length = Math.max(c.scale[0], c.scale[2]) * (0.6 + rand() * 0.5);
      frond(out, from, out3, length, length * 0.3, length * 0.18, 0.7 + rand() * 0.45);
    }
  }
  return out.geometry();
}

// Lit from the leaf's own normal on both faces. Three turns the normal round on
// a back face, which blackens every second leaf of a clump.
export function foliageMaterial(color = 0xffffff) {
  const material = new THREE.MeshStandardMaterial({
    color, vertexColors: true, roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    const chunk = THREE.ShaderChunk.normal_fragment_begin;
    const facing = "gl_FrontFacing ? 1.0 : - 1.0";
    if (!chunk.includes(facing)) {
      throw new Error("foliage.js: three's normal_fragment_begin no longer reads " +
        `"${facing}", so leaves cannot be lit the same on both faces.`);
    }
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <normal_fragment_begin>", chunk.replace(facing, "1.0"));
  };
  material.customProgramCacheKey = () => "foliage";
  return material;
}
