// An hour nothing is known about is lit as a clear day, whatever came before it.
//
// Run: node src/scene/test-weather-unknown.mjs
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const url = (name) => pathToFileURL(path.join(HERE, name)).href;
const src = fs.readFileSync(path.join(HERE, "weather.js"), "utf8")
  .replace(/^import \* as THREE.*$/m, "const THREE = globalThis.THREE_FOR_TEST;")
  .replace(/from "\.\/([^"]+)"/g, (_, name) => `from "${url(name)}"`);
class Any { constructor() { this.position = {}; } setAttribute() {} }
globalThis.THREE_FOR_TEST = { Vector3: Any, Fog: class { constructor(c, near, far) { this.near = near; this.far = far; } },
  BufferGeometry: Any, BufferAttribute: Any, PointsMaterial: Any, Points: Any };
const { Weather } = await import("data:text/javascript;base64," + Buffer.from(src).toString("base64"));

function look(states) {
  const seen = {};
  const w = new Weather({ add() {} }, {
    sky: { horizonColor: () => ({ clone: () => ({}) }), setAir: (...a) => { seen.air = a; }, setWind: (...a) => { seen.wind = a; } },
    ocean: { setWind: (...a) => { seen.sea = a; }, setWaves: (...a) => { seen.sea = a; } },
    sun: {}, hemi: {}, ambient: {} });
  states.forEach(s => w.apply(s));
  return { ...seen, sun: w.sun.intensity, hemi: w.hemi.intensity, fog: w.scene.fog.far, rain: w.rainOn };
}

const unknown = { predicted: true, beyond: true };
const storm = { cloud_cover_percent: 100, cloud_cover_low_percent: 100, cloud_cover_high_percent: 80,
  visibility_m: 1500, precipitation_mm: 4, wind_direction_degrees: 135, wind_speed_mps: 18,
  wave_height_m: 2, wave_direction_degrees: 135, wave_period_s: 6, aerosol_optical_depth: 0.9 };
const clear = { ...storm, cloud_cover_percent: 0, cloud_cover_low_percent: 0, visibility_m: 30000, precipitation_mm: 0 };

const afterStorm = look([storm, unknown]);
assert.deepEqual(afterStorm, look([clear, unknown]), "the last reading shows through an unknown hour");
assert.ok(afterStorm.sun > look([storm]).sun * 4, "an unknown hour is still under the storm's cloud");
assert.equal(afterStorm.rain, false);
assert.ok(afterStorm.air.every(v => v != null), "part of the sky was left as it was");
// A reading with a hole in it still keeps what it had. Only an hour with nothing starts over.
assert.equal(look([storm, { visibility_m: 9000 }]).sun, look([storm]).sun);
console.log("PASS: an hour with no known weather is lit the same whatever came before it.");
