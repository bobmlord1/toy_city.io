"use strict";
// =============================================================================
// src/world_config.js
// World size, street dimensions, ramp definitions, ground/road height queries.
// Change world constants here. driveSurfaceH(x,z) is the single source of truth for ground height.
// =============================================================================

// The city uses a flat baseplate beneath its buildings, ramps and modular street kit.
const MPH_PER_MS = 2.2369362920544;
const MPH_TO_MS = 1 / MPH_PER_MS;
// T-055: ramps are reusable assets. makeRamp() turns a position and a shape into the ramp record
// every system reads (drive surface, mesh, shadows, minimap, activities). Ramps run along +z:
// an up slope of length up, a flat deck of length flat, a down slope of length down.
// style picks how it is drawn (RAMP_STYLES in world_city.js): "tuning" or "stunt".
function makeRamp(id, x, startZ, { halfWidth, rise, up = 6, flat = 6, down = 6, style = "stunt", color = null }) {
  return {
    id,
    x,
    halfWidth,
    startZ,
    crestZ: startZ + up,
    flatEndZ: startZ + up + flat,
    endZ: startZ + up + flat + down,
    rise,
    style,
    color,
    flatY: 0,
  };
}
// The tuning ramp: a long blue tabletop ramp carrying the gold tuning pad. Move it by changing
// x and startZ here only; the pad, its stripes, the stop assist, the upgrade panel area, the
// shadows and the floating arrow all follow (tuningPadLayout below).
// (v0.28.1 moved it from startZ 20 to 14: its far end ran into the sidewalk at z = 55.)
// T-059: four more tuning ramps, one in each quarter of the city a block in from the corners,
// so a tuning pad is never far away. Each is one line; spots were picked clear of buildings,
// props, hills and activity spots (the smoke test checks).
const tuningRampShape = { halfWidth: 5.2, rise: 1.25, up: 6, flat: 14, down: 6, style: "tuning" };
const tuningRamps = [
  makeRamp("upgrade", 32, 14, tuningRampShape),
  makeRamp("upgrade-ne", 209, 207, tuningRampShape),
  makeRamp("upgrade-nw", -203, 193, tuningRampShape),
  makeRamp("upgrade-se", 222, -251, tuningRampShape),
  makeRamp("upgrade-sw", -241, -243, tuningRampShape),
];
const upgradeRamp = tuningRamps[0]; // the original pad near the start
// The gold tuning pad on the tuning ramp's deck, measured from the ramp's start. Pad and stripes
// sit above the deck surface, so anything drawn on the ramp (like shadows) must clear
// stripeLift + stripeHeight.
function tuningPadLayout(r) {
  const s = r.startZ;
  return {
    halfWidth: 3.85, // the gold pad
    z0: s + 11.2,
    z1: s + 17.2,
    deckLift: 0.16,
    stripeLift: 0.19,
    stripeHeight: 0.025,
    stripeZ0: s + 12.0, // first stripe; one every 1.25 while below stripeZ1
    stripeZ1: s + 16.8,
    centerZ: s + 14.9, // where the stop assist pulls toward
    acceptHalfX: 3.55, // atUpgradePad(): stopped within this box
    acceptZ0: s + 12.0,
    acceptZ1: s + 17.8,
    panelHalfX: 6.3, // nearUpgradePad() / stop assist area
    panelZ0: s + 8.5,
    panelZ1: s + 21.5,
  };
}
// Every tuning pad: its ramp plus the layout (pad.ramp, pad.centerZ, pad.acceptZ0, ...).
const tuningPads = tuningRamps.map((r) => ({ ramp: r, ...tuningPadLayout(r) }));
const upgradePad = tuningPads[0];
// Stunt ramps: shorter toy ramps in contrasting colours. Keep their footprints clear of
// buildings and trees (the map grid does this for anything placed after them).
const stuntRamps = [
  makeRamp("west-stunt", -78, -126, { halfWidth: 4.6, rise: 1.85, color: [0.98, 0.36, 0.12] }),
  makeRamp("east-stunt", 78, -32, { halfWidth: 4.8, rise: 2.15, color: [0.13, 0.72, 0.77] }),
  makeRamp("north-stunt", -74, 76, { halfWidth: 4.5, rise: 1.75, color: [0.75, 0.36, 0.92] }),
];
const allRamps = [...tuningRamps, ...stuntRamps];
// City-wide coordinate grid and shared street-kit dimensions.
const WORLD_HALF = 440,
  WORLD_SIZE = 880;
const PLAY_LIMIT = WORLD_HALF - 4; // vehicles and props stay within this (the ground ends at WORLD_HALF)
const streetLines = [];
for (let n = -3.5; n <= 3.5001; n += 1) streetLines.push(n * 110);
const ROAD_WIDTH = 14,
  ROAD_HALF_WIDTH = ROAD_WIDTH / 2;
const SIDEWALK_WIDTH = 5.5,
  SIDEWALK_OUTER = ROAD_HALF_WIDTH + SIDEWALK_WIDTH;
const ROAD_CHUNK_LENGTH = 22,
  ROAD_TOP_Y = 0.25;
const ROAD_COLLISION_CELL = 22,
  ROAD_COLLISION_CELLS = Math.ceil(WORLD_SIZE / ROAD_COLLISION_CELL);
const roadCollisionBuckets = new Map();
function registerStreetCollider(x, z, widthX, widthZ, topY) {
  const c = {
    minX: x - widthX / 2,
    maxX: x + widthX / 2,
    minZ: z - widthZ / 2,
    maxZ: z + widthZ / 2,
    topY,
  };
  const loX = clamp(
    Math.floor((c.minX + WORLD_HALF) / ROAD_COLLISION_CELL),
    0,
    ROAD_COLLISION_CELLS - 1,
  );
  const hiX = clamp(
    Math.floor((c.maxX + WORLD_HALF) / ROAD_COLLISION_CELL),
    0,
    ROAD_COLLISION_CELLS - 1,
  );
  const loZ = clamp(
    Math.floor((c.minZ + WORLD_HALF) / ROAD_COLLISION_CELL),
    0,
    ROAD_COLLISION_CELLS - 1,
  );
  const hiZ = clamp(
    Math.floor((c.maxZ + WORLD_HALF) / ROAD_COLLISION_CELL),
    0,
    ROAD_COLLISION_CELLS - 1,
  );
  for (let ix = loX; ix <= hiX; ix++)
    for (let iz = loZ; iz <= hiZ; iz++) {
      const key = ix * ROAD_COLLISION_CELLS + iz;
      let bucket = roadCollisionBuckets.get(key);
      if (!bucket) {
        bucket = [];
        roadCollisionBuckets.set(key, bucket);
      }
      bucket.push(c);
    }
}
// Current city build: one perfectly level baseplate. Hills are deferred until
// the street kit is stable and can be reintroduced as a separate world layer.
function baseTerrainH() {
  return 0;
}
// T-057: pillow hills, like cushions pushed up under the play mat. Each is one line: centre,
// radius and height. The profile is h * (1 - d^2/r^2)^2: a soft rounded top that flattens
// smoothly into the mat at the rim. Keep hills inside a block's lawn, clear of buildings, ramps,
// props and activity spots (the smoke test checks). Streets and sidewalks stay flat.
function makeHill(id, x, z, { r, h }) {
  return { id, x, z, r, h };
}
const pillowHills = [
  makeHill("east-park", 238, 94, { r: 21, h: 6 }),
  makeHill("west-start", -122, -14, { r: 17, h: 3.5 }),
  makeHill("far-southwest", -318, -232, { r: 23, h: 4 }),
  makeHill("southwest", -234, -116, { r: 20, h: 7 }),
  makeHill("west-north", -204, 96, { r: 23, h: 5 }),
  makeHill("north-west", -126, 204, { r: 21, h: 4 }),
  makeHill("southeast-corner", 346, -326, { r: 21, h: 6 }),
  makeHill("south", 96, -320, { r: 20, h: 5.5 }),
  makeHill("east", 344, 8, { r: 21, h: 3 }),
  makeHill("northeast", 202, 312, { r: 19, h: 6.5 }),
];
function pillowHillH(x, z) {
  let y = 0;
  for (const p of pillowHills) {
    const s2 = ((x - p.x) ** 2 + (z - p.z) ** 2) / (p.r * p.r);
    if (s2 < 1) y += p.h * (1 - s2) * (1 - s2); // hills never overlap, so adding is safe
  }
  return y;
}
function terrainH(x = 0, z = 0) {
  return pillowHillH(x, z);
}
function profileForRamp(r, x, z) {
  if (Math.abs(x - r.x) > r.halfWidth || z <= r.startZ || z >= r.endZ) return 0;
  if (z < r.crestZ) return (r.rise * (z - r.startZ)) / (r.crestZ - r.startZ);
  if (z < r.flatEndZ) return r.rise;
  return (r.rise * (r.endZ - z)) / (r.endZ - r.flatEndZ);
}
function rampProfile(x, z) {
  let h = 0;
  for (const r of allRamps) h = Math.max(h, profileForRamp(r, x, z));
  return h;
}
// Street support collision is generated from the exact same boxes as the render mesh.
function roadSurfaceAt(x, z) {
  if (x < -WORLD_HALF || x > WORLD_HALF || z < -WORLD_HALF || z > WORLD_HALF) return null;
  const ix = clamp(
    Math.floor((x + WORLD_HALF) / ROAD_COLLISION_CELL),
    0,
    ROAD_COLLISION_CELLS - 1,
  );
  const iz = clamp(
    Math.floor((z + WORLD_HALF) / ROAD_COLLISION_CELL),
    0,
    ROAD_COLLISION_CELLS - 1,
  );
  const bucket = roadCollisionBuckets.get(ix * ROAD_COLLISION_CELLS + iz);
  if (!bucket) return null;
  let top = -Infinity;
  for (const c of bucket)
    if (x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ && c.topY > top) top = c.topY;
  return Number.isFinite(top) ? top : null;
}
function driveSurfaceH(x, z) {
  const ramp = rampProfile(x, z),
    rampTop = terrainH(x, z) + (ramp > 0 ? ramp + 0.08 : 0);
  const streetTop = roadSurfaceAt(x, z);
  return streetTop === null ? rampTop : Math.max(rampTop, streetTop);
}
function isOnUpgradeRamp(x, z) {
  return tuningRamps.some((r) => Math.abs(x - r.x) <= r.halfWidth && z >= r.startZ && z <= r.endZ);
}
function isNearAnyRamp(x, z, margin = 1.5) {
  return allRamps.some(
    (r) =>
      Math.abs(x - r.x) < r.halfWidth + margin && z > r.startZ - margin && z < r.endZ + margin,
  );
}
function terrainNormal() {
  return [0, 1, 0];
}
