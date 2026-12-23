// The planted bank round 389: horsetail and long grass, ivy, bramble and bush, and
// the pink mallow beside the beach stairs. lot-plan.js says which stands where.
import * as THREE from "three";
import { cabinWorld } from "./cabin-frame.js";
import { foliageMaterial, leafClumpGeometry, tuftGeometry } from "./foliage.js";
import { plantings } from "./lot-plan.js";
import { seeded } from "./parts.js";

// Past this a blade is well under a pixel, and the ground is already green.
const SEEN_M = 260;

// across is a plant's reach over its height. sunk is how much of it is buried.
const LOOK = {
  horsetail: { shape: "feather", across: 0.72, sunk: 0, colors: [0x7f9a35, 0x8fa840, 0x6b8a2f, 0x9aae4a] },
  grass: { shape: "blade", across: 0.7, sunk: 0, colors: [0x8b9150, 0xa39c62, 0x74843c, 0x99a052] },
  ivy: { shape: "leaf", across: 2.0, sunk: 0.1, colors: [0x35502a, 0x2d4726, 0x405c2f] },
  bramble: { shape: "leaf", across: 0.85, sunk: 0.12, colors: [0x4f7031, 0x5e7f38, 0x456529, 0x6b8740] },
  bush: { shape: "thicket", across: 0.72, sunk: 0.1, colors: [0x44602f, 0x556f38, 0x39542a] },
  mallow: { shape: "feather", across: 0.7, sunk: 0, colors: [0x64823a, 0x728f45] },
};

function flowerGeometry() {
  // Nine open flowers over the top of one plant a metre high.
  const rand = seeded(77), pos = [], nor = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = 0.18 + rand() * 0.4, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 0.62 + rand() * 0.45;
    for (let k = 0; k < 5; k++) {
      const b = (k / 5) * Math.PI * 2, e = b + 1.15, s = 0.065;
      pos.push(x, y, z, x + Math.cos(e) * s, y + 0.025, z + Math.sin(e) * s, x + Math.cos(b) * s, y + 0.025, z + Math.sin(b) * s);
      for (let v = 0; v < 3; v++) nor.push(0, 1, 0);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(pos.length).fill(1), 3));
  return g;
}

export function buildBankPlants(scene, groundAt, surfaces) {
  const plants = plantings(groundAt, surfaces);
  const shapes = {
    feather: tuftGeometry({ blades: 15, width: 0.028, spread: 0.95, droop: 0.42, seed: 5 }),
    blade: tuftGeometry({ blades: 10, width: 0.024, spread: 0.7, droop: 0.2, seed: 6 }),
    leaf: leafClumpGeometry({ leaves: 80, size: 0.16, seed: 7 }),
    thicket: leafClumpGeometry({ leaves: 260, size: 0.085, seed: 8 }),
  };
  const group = new THREE.Group(), material = foliageMaterial();
  group.name = "bank-plants";
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const at = new THREE.Vector3(), size = new THREE.Vector3(), color = new THREE.Color();
  const place = (geometry, list, paint, noShadow) => {
    const mesh = new THREE.InstancedMesh(geometry, material, list.length);
    list.forEach((p, i) => {
      const look = LOOK[p.kind], w = cabinWorld(p.x, p.z), across = p.height * look.across;
      at.set(w.x, p.y - look.sunk * p.height, w.z);
      mesh.setMatrixAt(i, m.compose(at, q.setFromAxisAngle(up, p.turn), size.set(across, p.height, across)));
      mesh.setColorAt(i, paint(p));
    });
    mesh.userData.noShadow = noShadow;
    group.add(mesh);
  };
  for (const shape of Object.keys(shapes)) {
    const list = plants.filter(p => LOOK[p.kind].shape === shape);
    if (!list.length) throw new Error(`buildBankPlants: nothing on the bank wants the ${shape} shape. Check kindAt in lot-plan.js.`);
    place(shapes[shape], list, p => {
      const colors = LOOK[p.kind].colors;
      return color.setHex(colors[Math.floor(p.tint * colors.length)]);
    }, shape === "feather" || shape === "blade");
  }
  place(flowerGeometry(), plants.filter(p => p.kind === "mallow"),
    p => color.setHex(p.tint > 0.25 ? 0xd86fae : 0xe59ac6), true);
  scene.add(group);
  const middle = cabinWorld(3, 3);
  return { group, plants: plants.length, update(camera) {
    group.visible = Math.hypot(camera.position.x - middle.x, camera.position.y - 9, camera.position.z - middle.z) < SEEN_M;
  } };
}
