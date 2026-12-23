// The cabin's own axes: x east across the ridge, z south along it, metres, from
// the centre of the roof. Everything standing round the house is laid out in them.

// World metres. The centre of the roof the lidar measured, and how far the
// building is turned, which the lidar could not measure and the footprint did.
export const AT = { x: -34.17, z: -7.03 };
export const YAW = 0.318;    // 18.2°, off the long edge of the traced footprint

export function cabinWorld(x, z) {
  return { x: AT.x + x * Math.cos(YAW) + z * Math.sin(YAW),
    z: AT.z - x * Math.sin(YAW) + z * Math.cos(YAW) };
}
export function cabinLocal(x, z) {
  const dx = x - AT.x, dz = z - AT.z;
  return { x: dx * Math.cos(YAW) - dz * Math.sin(YAW), z: dx * Math.sin(YAW) + dz * Math.cos(YAW) };
}
