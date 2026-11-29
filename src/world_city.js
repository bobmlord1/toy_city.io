"use strict";
// =============================================================================
// src/world_city.js
// Yard, ramp meshes, buildings, trees/rocks, lamps; finishes worldMesh.
// Static scenery. Everything here is built once at startup into worldB.
// =============================================================================

// A compact yard apron, with painted parking lines.
worldB.useMaterial(0.91, 0, 3); // worn concrete
worldB.box(
  -29,
  terrainH(-29, 15) + 0.12,
  5,
  -5,
  terrainH(-29, 15) + 0.22,
  27,
  [0.34, 0.36, 0.34],
);
for (let x = -24; x < -7; x += 5) {
  const y = terrainH(x, 15) + 0.25;
  worldB.box(x - 0.08, y, 7, x + 0.08, y + 0.01, 24, [0.82, 0.82, 0.72]);
}
// T-055: every ramp is drawn by one builder from its record (makeRamp in world_config.js) and a
// style. The tuning style is the long toy-blue tabletop; the stunt style uses the ramp's own
// colour. The surface the cars drive on comes from the same record (driveSurfaceH), so a ramp
// added to allRamps is drawn and drivable with no other code.
const RAMP_STYLES = {
  tuning: {
    material: [0.22, 0.025, 0],
    deck: () => [0.12, 0.43, 0.7],
    cheek: [0.075, 0.27, 0.48],
    // Deck height from the combined ramp profile, 0.08 above it; slope from the profile alone.
    deckY: (r, z, inner) => terrainH(r.x, z) + rampProfile(r.x, z) + 0.08,
    slope: (r, z0, z1) => (rampProfile(r.x, z1 - 0.001) - rampProfile(r.x, z0 + 0.001)) / (z1 - z0),
    edge: { material: [0.18, 0, 0], color: [0.99, 0.73, 0.12], from: 1.2, toEnd: 0.4, inset: 0.18, hx: 0.14, hz: 0.34, h: 0.16,
      y: (r, x, z) => terrainH(x, z) + rampProfile(x, z) + 0.09 },
  },
  stunt: {
    material: [0.2, 0.015, 0],
    deck: (r) => r.color,
    cheek: [0.12, 0.19, 0.27],
    deckY: (r, z, inner) => terrainH(r.x, z) + profileForRamp(r, r.x, inner) + 0.075,
    slope: null, // from the deck heights
    edge: { material: [0.17, 0, 0], color: [0.99, 0.77, 0.16], from: 1, toEnd: 0.3, inset: 0.16, hx: 0.13, hz: 0.3, h: 0.15,
      y: (r, x, z) => driveSurfaceH(x, z) + 0.085 },
  },
};
function buildRampMesh(b, r) {
  const st = RAMP_STYLES[r.style];
  const left = r.x - r.halfWidth,
    right = r.x + r.halfWidth;
  b.useMaterial(...st.material);
  for (const [z0, z1] of [
    [r.startZ, r.crestZ],
    [r.crestZ, r.flatEndZ],
    [r.flatEndZ, r.endZ],
  ]) {
    const y0 = st.deckY(r, z0, z0 + 0.001),
      y1 = st.deckY(r, z1, z1 - 0.001);
    const slope = st.slope ? st.slope(r, z0, z1) : (y1 - y0) / (z1 - z0),
      normal = normalize([0, 1, -slope]);
    // Top surface and thick side cheeks make the ramp read as a separate toy.
    b.quad([left, y0, z0], [left, y1, z1], [right, y1, z1], [right, y0, z0], st.deck(r), normal);
    const bottom0 = terrainH(r.x, z0) + 0.015,
      bottom1 = terrainH(r.x, z1) + 0.015;
    b.quad([left, bottom0, z0], [left, bottom1, z1], [left, y1, z1], [left, y0, z0], st.cheek, [-1, 0, 0]);
    b.quad([right, bottom0, z0], [right, y0, z0], [right, y1, z1], [right, bottom1, z1], st.cheek, [1, 0, 0]);
  }
  // Bright yellow edge blocks along both sides.
  const e = st.edge;
  b.useMaterial(...e.material);
  for (const side of [-1, 1])
    for (let z = r.startZ + e.from; z < r.endZ - e.toEnd; z += 2.8) {
      const x = r.x + side * (r.halfWidth - e.inset),
        y = e.y(r, x, z);
      b.box(x - e.hx, y, z - e.hz, x + e.hx, y + e.h, z + e.hz, e.color);
    }
}
// The gold tuning pad and its stripes on the tuning ramp's flat deck (layout: tuningPadLayout).
function buildTuningPadMesh(b, r) {
  const L = tuningPadLayout(r);
  const px0 = r.x - L.halfWidth,
    px1 = r.x + L.halfWidth,
    pz0 = L.z0,
    pz1 = L.z1;
  const py = (x, z) => terrainH(x, z) + rampProfile(x, z) + L.deckLift;
  b.quad(
    [px0, py(px0, pz0), pz0],
    [px0, py(px0, pz1), pz1],
    [px1, py(px1, pz1), pz1],
    [px1, py(px1, pz0), pz0],
    [0.98, 0.75, 0.16],
    [0, 1, 0],
  );
  b.useMaterial(0.15, 0, 0);
  for (let z = L.stripeZ0; z < L.stripeZ1; z += 1.25) {
    const y = terrainH(r.x, z) + rampProfile(r.x, z) + L.stripeLift;
    b.box(r.x - 3.25, y, z - 0.1, r.x + 3.25, y + L.stripeHeight, z + 0.1, [1.0, 0.94, 0.58]);
  }
}
for (const r of tuningRamps) {
  buildRampMesh(worldB, r);
  buildTuningPadMesh(worldB, r);
}
for (const r of stuntRamps) buildRampMesh(worldB, r);

const buildingColliders = [];
const staticShadowCasters = [];
function addBuilding(x, z, w, d, h, color, roof = [0.27, 0.3, 0.31], kind = "house") {
  // T-055: placement rules go through the shared map grid (src/map_grid.js).
  if (mapBlocked(x, z, w / 2, d / 2, { street: 1.0 })) return; // never in a street or sidewalk corridor
  if (mapBlocked(x, z, 0, 0, { ramp: Math.max(w, d) * 0.5 + 1.5 })) return; // clear of ramp runouts
  const newHW = w / 2 + 0.62,
    newHL = d / 2 + 0.62;
  if (mapBlocked(x, z, newHW, newHL, { building: 2.2 })) return; // no overlapping footprints
  const base = terrainH(x, z),
    buriedBase = base - 28,
    wallH = Math.max(8.5, h * 1.52),
    wallTop = base + wallH;
  // IMPORTANT: extend the building mass 28 world units below the local ground.
  // Terrain height varies across each footprint; a deep foundation prevents visible hovering.
  // Square walls and a separate, slightly raised roof cap keep the top perfectly flat.
  worldB.useMaterial(0.34, 0.015, 3);
  worldB.box(x - w / 2, buriedBase, z - d / 2, x + w / 2, wallTop, z + d / 2, color);
  worldB.useMaterial(0.23, 0.02, 4);
  worldB.box(
    x - w / 2 - 0.58,
    wallTop + 0.055,
    z - d / 2 - 0.58,
    x + w / 2 + 0.58,
    wallTop + 0.62,
    z + d / 2 + 0.58,
    roof,
  );
  // Four molded roof studs make the buildings read like oversized construction toys.
  worldB.useMaterial(0.19, 0, 6);
  const studColor = [
    Math.min(1, roof[0] * 1.18 + 0.08),
    Math.min(1, roof[1] * 1.18 + 0.08),
    Math.min(1, roof[2] * 1.18 + 0.08),
  ];
  for (const sx of [-w * 0.34, w * 0.34])
    for (const sz of [-d * 0.34, d * 0.34])
      worldB.cylinderY(x + sx, wallTop + 0.62, z + sz, 0.19, 0.13, studColor, 12);
  // Repeated glossy window blocks make the taller buildings feel deliberately designed.
  worldB.useMaterial(0.17, 0.015, 6);
  const front = z + d / 2 + 0.045;
  const rows = [];
  for (let level = 2.0; level < wallH - 1.35; level += 3.05) rows.push(level);
  const columns = w > 13 ? 4 : 2;
  for (const level of rows) {
    for (let c = 0; c < columns; c++) {
      const wx = x + (c - (columns - 1) / 2) * (w / (columns + 0.7));
      const ww = Math.min(1.25, w / (columns + 1.4));
      worldB.box(
        wx - ww / 2,
        base + level,
        front,
        wx + ww / 2,
        base + level + 1.05,
        front + 0.075,
        [0.13, 0.56, 0.76],
      );
    }
  }
  // A chunky contrasting entrance sits at ground level.
  worldB.useMaterial(0.24, 0.01, 6);
  worldB.box(
    x - 0.52,
    base,
    z + d / 2 + 0.045,
    x + 0.52,
    base + 2.1,
    z + d / 2 + 0.13,
    [0.96, 0.68, 0.24],
  );
  const collider = {
    id: "building-" + buildingColliders.length,
    x,
    z,
    hw: w / 2 + 0.62,
    hl: d / 2 + 0.62,
    yaw: 0,
    bottomY: buriedBase,
    topY: wallTop + 0.62,
    kind: "building",
  };
  buildingColliders.push(collider);
  mapClaim("building", x, z, collider.hw, collider.hl, collider);
  staticShadowCasters.push({
    x,
    z,
    hw: w / 2,
    hl: d / 2,
    yaw: 0,
    height: wallH + 0.65,
    alpha: 0.32,
  });
}
addBuilding(-34, 31, 18, 19, 7, [0.96, 0.53, 0.22], [0.18, 0.33, 0.62], "warehouse");
addBuilding(-20, 37, 9, 9, 4.2, [0.98, 0.79, 0.27], [0.74, 0.25, 0.13]);
addBuilding(26, 7, 9, 8, 4.8, [0.18, 0.7, 0.86], [0.08, 0.3, 0.76]);
addBuilding(39, -2, 8, 9, 4.5, [0.94, 0.39, 0.54], [0.52, 0.12, 0.25]);
addBuilding(28, -37, 11, 10, 5, [0.43, 0.78, 0.38], [0.18, 0.43, 0.17]);
addBuilding(78, 13, 12, 11, 5.5, [0.72, 0.55, 0.94], [0.28, 0.18, 0.58]);
addBuilding(-75, -28, 12, 10, 4.7, [0.97, 0.61, 0.32], [0.68, 0.24, 0.12]);
// Expanded 4x4 city districts. The original central district remains intact; the
// surrounding 15 chunks receive deterministic clusters of buildings with varied
// footprints and heights. Buildings sit in street blocks, never on the road grid.
{
  const palette = [
    [
      [0.96, 0.53, 0.22],
      [0.18, 0.33, 0.62],
    ],
    [
      [0.18, 0.7, 0.86],
      [0.08, 0.3, 0.76],
    ],
    [
      [0.94, 0.39, 0.54],
      [0.52, 0.12, 0.25],
    ],
    [
      [0.43, 0.78, 0.38],
      [0.18, 0.43, 0.17],
    ],
    [
      [0.72, 0.55, 0.94],
      [0.28, 0.18, 0.58],
    ],
    [
      [0.97, 0.75, 0.32],
      [0.64, 0.25, 0.12],
    ],
    [
      [0.4, 0.68, 0.82],
      [0.16, 0.3, 0.48],
    ],
    [
      [0.92, 0.62, 0.36],
      [0.55, 0.24, 0.12],
    ],
  ];
  let seed = 73421;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let bx = -3; bx <= 3; bx++)
    for (let bz = -3; bz <= 3; bz++) {
      // Leave the original center chunk's hand-authored landmark cluster undisturbed.
      if (bx === 0 && bz === 0) continue;
      const cx = bx * 110,
        cz = bz * 110;
      const count = 1 + (rand() > 0.36 ? 1 : 0) + (rand() > 0.78 ? 1 : 0);
      for (let j = 0; j < count; j++) {
        const w = 9 + rand() * 15,
          d = 9 + rand() * 15;
        const x = cx + (rand() - 0.5) * 48,
          z = cz + (rand() - 0.5) * 48;
        const heightRoll = rand();
        const h =
          heightRoll < 0.22
            ? 20 + rand() * 17
            : heightRoll < 0.62
              ? 10 + rand() * 11
              : 4.5 + rand() * 5.5;
        const pair = palette[Math.floor(rand() * palette.length)];
        addBuilding(x, z, w, d, h, pair[0], pair[1], h > 19 ? "tower" : "city-block");
      }
    }
}
// Trees, rocks and roadside details. Scatter them through the expanded districts,
// while preserving clearance around streets, buildings and stunt ramps.
// T-055: scenery types. Each entry scatters one kind of scenery over the city from its own seed:
// sample() picks a spot (and size) from the random stream, blocked() says whether the map grid
// rules it out, build() draws it and claims its footprint. Adding a new scenery kind is one entry.
// (The random stream is used in the same order as before, so the city is unchanged.)
const SCENERY_TYPES = [
  {
    id: "tree",
    count: 420,
    seed: 918273,
    material: [0.96, 0, 5],
    sample: (rand) => ({ x: -425 + rand() * 850, z: -425 + rand() * 850, r: 0.65 + rand() * 0.42 }),
    // T-061 (owner playtest 2026-11-29): trees were far too small and had no collision. Each tree
    // is now scaled 3x to 4x (TREE_SCALE_MIN..MAX; the variation comes from the tree's index, so
    // the random stream and the spots tried are unchanged), and its trunk is solid. The whole
    // canopy stays off streets and sidewalks (it would hit the semi and the lamps), buildings,
    // ramps and rocks. Trees have their own mesh (treeMesh) so activities.js can clear any that
    // stand on an activity spot (clearTreesNear) once the activity data exists.
    blocked: ({ x, z, r, i }) => {
      const s = treeScale(i),
        crown = r * 0.82 * s;
      return mapBlocked(x, z, crown, crown, { street: 0.3, ramp: 2, building: 1.5, rock: 1 });
    },
    build(b, { x, z, r, i }) {
      const s = treeScale(i),
        k = r * s,
        trunk = 0.17 * s;
      // A solid trunk (cars bump into it like a rock) and a soft shadow under the canopy.
      const collider = { id: "tree-" + i, x, z, hw: trunk * 1.1, hl: trunk * 1.1, yaw: 0, kind: "tree" };
      buildingColliders.push(collider);
      const shadow = { x, z, hw: k * 0.7, hl: k * 0.7, yaw: 0, height: 3.0 * s, alpha: 0.13 };
      staticShadowCasters.push(shadow);
      const claim = mapClaim("tree", x, z, k * 0.82, k * 0.82);
      sceneryTrees.push({ x, z, k, s, trunk, collider, shadow, claim });
    },
  },
  {
    id: "rock",
    count: 220,
    seed: 123987,
    material: [0.94, 0, 3],
    sample: (rand) => ({ x: -428 + rand() * 856, z: -428 + rand() * 856 }),
    blocked: ({ x, z }) => mapBlocked(x, z, 0, 0, { building: 2, rock: 2, street: 1.0, ramp: 2 }),
    build(b, { x, z }, i) {
      const y = terrainH(x, z);
      b.box(x - 0.42, y, z - 0.34, x + 0.42, y + 0.45, z + 0.34, [0.48, 0.52, 0.49]);
      staticShadowCasters.push({ x, z, hw: 0.45, hl: 0.38, yaw: 0, height: 0.5, alpha: 0.16 });
      // Rocks are solid: cars bump into them like small buildings.
      const rock = { id: "rock-" + i, x, z, hw: 0.42, hl: 0.34, yaw: 0, kind: "rock" };
      buildingColliders.push(rock);
      mapClaim("rock", x, z, rock.hw, rock.hl, rock);
    },
  },
];
const sceneryTrees = [];
function buildTreeMesh() {
  const b = new MeshBuilder();
  for (const { x, z, k, s, trunk } of sceneryTrees) {
    const y = terrainH(x, z);
    b.useMaterial(0.28, 0, 5);
    b.box(x - trunk, y - 0.05, z - trunk, x + trunk, y + 1.5 * s, z + trunk, [0.48, 0.25, 0.09]); // trunk
    b.useMaterial(0.24, 0, 7);
    b.box(x - k * 0.82, y + 1.08 * s, z - k * 0.82, x + k * 0.82, y + 2.25 * s, z + k * 0.82, [0.1, 0.61, 0.17]);
    b.box(x - k * 0.62, y + 2.05 * s, z - k * 0.62, x + k * 0.62, y + 3.18 * s, z + k * 0.62, [0.14, 0.69, 0.2]);
    b.box(x - k * 0.4, y + 2.98 * s, z - k * 0.4, x + k * 0.4, y + 3.92 * s, z + k * 0.4, [0.21, 0.76, 0.24]);
    b.cylinderY(x, y + 3.92 * s, z, k * 0.2, 0.11 * s, [0.35, 0.84, 0.29], 10);
  }
  return b.finish();
}
// Remove trees whose canopy comes within `clearance` of any point (activity spots); returns how
// many went. Rebuilds the tree mesh; the caller rebuilds static shadows if shadows already exist.
function clearTreesNear(points, clearance) {
  const before = sceneryTrees.length;
  for (let i = sceneryTrees.length - 1; i >= 0; i--) {
    const t = sceneryTrees[i];
    if (!points.some((p) => Math.hypot(p.x - t.x, p.z - t.z) < clearance + t.k * 0.82)) continue;
    sceneryTrees.splice(i, 1);
    buildingColliders.splice(buildingColliders.indexOf(t.collider), 1);
    t.shadow.hidden = true;
    mapUnclaim(t.claim);
  }
  if (sceneryTrees.length !== before) {
    disposeMesh(treeMesh);
    treeMesh = buildTreeMesh();
  }
  return before - sceneryTrees.length;
}
const TREE_SCALE_MIN = 3,
  TREE_SCALE_MAX = 4;
function treeScale(i) {
  // An even spread between min and max, different for neighbouring trees (golden ratio steps).
  return TREE_SCALE_MIN + (TREE_SCALE_MAX - TREE_SCALE_MIN) * ((i * 0.6180339887) % 1);
}
function scatterScenery(b, type) {
  let seed = type.seed;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  b.useMaterial(...type.material);
  for (let i = 0; i < type.count; i++) {
    const spot = type.sample(rand);
    spot.i = i;
    if (type.blocked(spot)) continue;
    type.build(b, spot, i);
  }
}
for (const type of SCENERY_TYPES) scatterScenery(worldB, type);
let treeMesh = buildTreeMesh();
// Street lamps (T-056): only on sidewalks, with the arm reaching out over the road.
// Each block of every street gets one lamp per side, staggered so the two sides alternate,
// and set back from the intersections. Lamps ask the map grid so they never stand in a ramp
// or a building, and claim their spot. They are not solid (a lamp should never trap a car).
// T-061: lamps are smashable (collisions.js, updateLampSmashes): they never move, and a car
// driving into one snaps it off, leaving the foot. They have their own mesh (lampMesh), rebuilt
// when one breaks, so the world mesh never changes.
const LAMP_SETBACK = SIDEWALK_OUTER - 1.0; // pole distance from the street centre line
const LAMP_REACH = 5.2; // arm length toward the road; the head hangs over the outer lane
const LAMP_HEIGHT = 4.4;
const streetLamps = [];
function buildStreetLamp(b, px, pz, dx, dz, broken = false) {
  // (dx, dz): unit direction from the pole toward the road (one axis only).
  const y = ROAD_TOP_Y;
  const box = (a0, a1, w, y0, y1, color) => {
    // a0..a1 along the arm direction from the pole, w half width across it.
    const x0 = px + dx * a0, x1 = px + dx * a1, z0 = pz + dz * a0, z1 = pz + dz * a1;
    b.box(Math.min(x0, x1) - Math.abs(dz) * w, y + y0, Math.min(z0, z1) - Math.abs(dx) * w,
      Math.max(x0, x1) + Math.abs(dz) * w, y + y1, Math.max(z0, z1) + Math.abs(dx) * w, color);
  };
  // Faces drawn exactly on the sidewalk surface flicker against it (z-fighting; faces are not
  // culled), so the foot sinks a little into the sidewalk and the pole starts inside the foot.
  box(-0.22, 0.22, 0.22, -0.06, 0.22, [0.2, 0.22, 0.23]); // foot
  if (broken) {
    box(-0.12, 0.12, 0.12, 0.1, 0.55, [0.22, 0.25, 0.26]); // snapped-off stub
    return;
  }
  box(-0.12, 0.12, 0.12, 0.1, LAMP_HEIGHT, [0.22, 0.25, 0.26]); // pole
  // The arm stops short of the head's far end; matching end faces would flicker (z-fighting).
  box(-0.05, LAMP_REACH - 0.2, 0.08, LAMP_HEIGHT - 0.2, LAMP_HEIGHT - 0.02, [0.28, 0.3, 0.3]); // arm
  box(LAMP_REACH - 0.75, LAMP_REACH, 0.3, LAMP_HEIGHT - 0.3, LAMP_HEIGHT + 0.05, [0.92, 0.83, 0.52]); // head
}
for (let i = 0; i + 1 < streetLines.length; i++) {
  const mid = (streetLines[i] + streetLines[i + 1]) / 2,
    quarter = (streetLines[i + 1] - streetLines[i]) / 4;
  for (const line of streetLines)
    for (const along of ["z", "x"])
      for (const side of [-1, 1]) {
        const t = mid + side * quarter; // staggered: one side near each end of the block
        const off = line + side * LAMP_SETBACK;
        const px = along === "z" ? off : t,
          pz = along === "z" ? t : off;
        if (mapBlocked(px, pz, 0.3, 0.3, { ramp: 1.5, building: 0.5 })) continue;
        const dx = along === "z" ? -side : 0,
          dz = along === "z" ? 0 : -side;
        const shadow = { x: px, z: pz, hw: 0.14, hl: 0.14, yaw: 0, height: LAMP_HEIGHT, alpha: 0.12 };
        const lamp = { id: "lamp-" + streetLamps.length, x: px, z: pz, dx, dz, street: line, along, broken: false, shadow };
        streetLamps.push(lamp);
        mapClaim("lamp", px, pz, 0.22, 0.22, lamp);
        staticShadowCasters.push(shadow);
      }
}
function buildLampMesh() {
  const b = new MeshBuilder();
  b.useMaterial(0.34, 0.72, 6);
  for (const l of streetLamps) buildStreetLamp(b, l.x, l.z, l.dx, l.dz, l.broken);
  return b.finish();
}
let lampMesh = buildLampMesh();
const worldMesh = worldB.finish();
