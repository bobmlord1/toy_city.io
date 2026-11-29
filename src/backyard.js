"use strict";
// =============================================================================
// src/backyard.js (T-026)
// The backyard around the play mat: the real lawn the mat lies on (with mowing stripes), tall
// grass tufts along the mat's edge, clumps of tulips, a wooden fence, the house (inside the
// fence, facing the mat), two trees, shrubs and a sandbox.
// It is scenery only: no collisions, never reachable (the play area ends at PLAY_LIMIT).
//
// Scale: a toy car is about 4 units long, roughly 10 cm, so 1 unit is about 2.5 cm. The fence is a
// normal 1.8 m garden fence (72 units) about 40 m away; the house is a real house beyond it.
//
// Drawing: one mesh, one draw call, drawn first in each frame with its own far plane (the city's
// stops at 1400) and a lighter haze, then the depth buffer is cleared so the city always draws on
// top. Everything here lies outside the mat, so nothing in it can sit in front of the city.
// Flat "cards" (single triangles and quads) keep it cheap; they are lit from the mat's side.
// =============================================================================

const BACKYARD_FAR = 7000;
const BACKYARD_FOG = [1200, 6500]; // haze start and end for the scenery (the city uses 480 to 1050)
const BACKYARD_FENCE = { x: 1750, zNear: -1500, zFar: 1900, height: 72, plank: 9 };
const MAT_EDGE = WORLD_HALF; // the play mat is the lawn box, +-WORLD_HALF
// The house stands inside the yard, its back to the far fence, facing the mat.
const BACKYARD_HOUSE = { x: -250, halfWidth: 620, z: 1360, depth: 420, height: 300 };

function buildBackyardMesh() {
  const b = new MeshBuilder();
  // Repeatable randomness so the yard looks the same every visit.
  let seed = 4242;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const jitter = (c, amount) => c.map((v) => clamp(v * (1 + (rnd() - 0.5) * amount), 0, 1));
  // A flat card lit from the side that faces the middle of the mat.
  const card = (p, q, r, color) => {
    const n = cross([q[0] - p[0], q[1] - p[1], q[2] - p[2]], [r[0] - p[0], r[1] - p[1], r[2] - p[2]]);
    const toMid = [-p[0], 30 - p[1], -p[2]];
    if (n[0] * toMid[0] + n[1] * toMid[1] + n[2] * toMid[2] < 0) b.tri(p, r, q, color);
    else b.tri(p, q, r, color);
  };

  // --- The real lawn, just below the mat (the mat is 0.75 thick), with mowing stripes. ---
  b.useMaterial(0.95, 0, 0);
  const W = BACKYARD_FENCE;
  b.box(-W.x, -2, W.zNear, W.x, -0.8, W.zFar, [0.36, 0.55, 0.24]);
  for (let x = -W.x, i = 0; x < W.x; x += 140, i++)
    if (i % 2)
      b.quad([x, -0.79, W.zNear], [x + 140, -0.79, W.zNear], [x + 140, -0.79, W.zFar], [x, -0.79, W.zFar], [0.42, 0.62, 0.28], [0, 1, 0]);
  // Beyond the fence: the neighbour's grass, a little darker, out to the horizon.
  b.box(-BACKYARD_FAR, -3, -BACKYARD_FAR, BACKYARD_FAR, -2.1, BACKYARD_FAR, [0.3, 0.47, 0.22]);

  // --- Tall grass tufts along the mat's edge (blades 5 to 16 units: real lawn next to small toys).
  b.useMaterial(0.9, 0, 0);
  const tuft = (x, z) => {
    const blades = 5 + Math.floor(rnd() * 5);
    for (let k = 0; k < blades; k++) {
      const a = rnd() * Math.PI * 2,
        h = 5 + rnd() * 11,
        w = 0.5 + rnd() * 0.6,
        lean = 1 + rnd() * 3;
      const bx = x + Math.cos(a) * rnd() * 2,
        bz = z + Math.sin(a) * rnd() * 2;
      const px = Math.cos(a + Math.PI / 2) * w,
        pz = Math.sin(a + Math.PI / 2) * w;
      const tip = [bx + Math.cos(a) * lean, h, bz + Math.sin(a) * lean];
      card([bx - px, -0.8, bz - pz], [bx + px, -0.8, bz + pz], tip, jitter([0.3, 0.58, 0.2], 0.35));
    }
  };
  for (let side = 0; side < 4; side++)
    for (let t = -MAT_EDGE - 40; t <= MAT_EDGE + 40; t += 14 + rnd() * 16) {
      const out = MAT_EDGE + 8 + rnd() * 60;
      const [x, z] = side === 0 ? [t, out] : side === 1 ? [t, -out] : side === 2 ? [out, t] : [-out, t];
      tuft(x, z);
      if (rnd() < 0.35) tuft(x + (rnd() - 0.5) * 20, z + (rnd() - 0.5) * 20);
    }

  // --- Tulips: short, closed, in small clumps of one colour (owner, 2026-11-28: the tall daisies
  // and dandelions did not read on phones; a fat bright bud on a short stem does). ---
  const TULIP_COLORS = [
    [0.93, 0.18, 0.22], // red
    [0.98, 0.48, 0.66], // pink
    [0.99, 0.8, 0.16], // yellow
    [0.98, 0.5, 0.14], // orange
    [0.62, 0.34, 0.86], // purple
  ];
  const tulip = (x, z, color, s) => {
    const h = (11 + rnd() * 7) * s; // stem
    b.useMaterial(0.8, 0, 0);
    b.box(x - 0.45 * s, -0.8, z - 0.45 * s, x + 0.45 * s, h, z + 0.45 * s, [0.3, 0.55, 0.22]);
    // Two broad leaves from the base, facing the mat.
    const face = Math.atan2(-z, -x) + (rnd() - 0.5) * 1.2;
    for (const side of [-1, 1]) {
      const a = face + side * 0.9;
      const ox = Math.cos(a),
        oz = Math.sin(a);
      card([x - oz * 1.6 * s, -0.8, z + ox * 1.6 * s], [x + oz * 1.6 * s, -0.8, z - ox * 1.6 * s], [x + ox * 4 * s, h * 0.75, z + oz * 4 * s], [0.32, 0.6, 0.24]);
    }
    // Closed bud: a smooth egg (a turned profile, sides only) closing to a point at the top.
    b.useMaterial(0.45, 0, 0);
    const budH = 7.5 * s,
      budR = 2.9 * s,
      seg = 6;
    const profile = [
      [0.35, 0],
      [0.85, 0.22],
      [1.0, 0.5],
      [0.82, 0.8],
      [0.0, 1.0],
    ].map(([r, y]) => [r * budR, h + y * budH]);
    for (let i = 0; i + 1 < profile.length; i++)
      for (let k = 0; k < seg; k++) {
        const a0 = (k / seg) * Math.PI * 2,
          a1 = ((k + 1) / seg) * Math.PI * 2;
        const P = ([r, y], ang) => [x + Math.cos(ang) * r, y, z + Math.sin(ang) * r];
        const n = (ang) => [Math.cos(ang), 0.35, Math.sin(ang)]; // rounded shading
        b.tri(P(profile[i], a0), P(profile[i + 1], a1), P(profile[i + 1], a0), color, n(a0), n(a1), n(a0));
        if (profile[i][0] > 0 && profile[i + 1][0] > 0)
          b.tri(P(profile[i], a0), P(profile[i], a1), P(profile[i + 1], a1), color, n(a0), n(a1), n(a1));
        else b.tri(P(profile[i], a0), P(profile[i], a1), P(profile[i + 1], a1), color, n(a0), n(a1), n(a1));
      }
  };
  const tulipClump = (x, z) => {
    const color = TULIP_COLORS[Math.floor(rnd() * TULIP_COLORS.length)];
    const n = 3 + Math.floor(rnd() * 3);
    for (let k = 0; k < n; k++) tulip(x + (rnd() - 0.5) * 22, z + (rnd() - 0.5) * 22, jitter(color, 0.08), 1.15 + rnd() * 0.35);
  };
  for (let k = 0; k < 26; k++) {
    // Clumps on a ring around the mat, never on it, and inside the fence.
    const a = rnd() * Math.PI * 2;
    const r = MAT_EDGE * (1.18 + rnd() * 1.6);
    const x = clamp(Math.cos(a) * r * 1.2, -W.x + 80, W.x - 80),
      z = clamp(Math.sin(a) * r, W.zNear + 80, W.zFar - 80);
    if (Math.max(Math.abs(x), Math.abs(z)) < MAT_EDGE + 40) continue;
    const Hs = BACKYARD_HOUSE;
    if (Math.abs(x - Hs.x) < Hs.halfWidth + 120 && z > Hs.z - 140) continue; // not in or at the house
    tulipClump(x, z);
  }

  // --- Wooden privacy fence around the yard (planks with a pointed top, two rails). ---
  b.useMaterial(0.85, 0, 0);
  const fenceSide = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0),
      n = Math.ceil(len / W.plank);
    const dx = (x1 - x0) / n,
      dz = (z1 - z0) / n;
    for (let i = 0; i < n; i++) {
      const ax = x0 + dx * i,
        az = z0 + dz * i,
        bx = ax + dx * 0.94,
        bz = az + dz * 0.94;
      const h = W.height * (0.97 + rnd() * 0.05);
      const wood = jitter([0.66, 0.52, 0.38], 0.14);
      card([ax, -2, az], [bx, -2, bz], [bx, h, bz], wood);
      card([ax, -2, az], [bx, h, bz], [ax, h, az], wood);
      card([ax, h, az], [bx, h, bz], [(ax + bx) / 2, h + 3, (az + bz) / 2], wood); // dog-ear top
    }
    for (const y of [16, 56]) {
      // Rails sit just in front of the planks on the yard side.
      const ox = -Math.sign((x0 + x1) / 2) * 1.5 * (Math.abs(x1 - x0) < 1 ? 1 : 0),
        oz = -Math.sign((z0 + z1) / 2) * 1.5 * (Math.abs(z1 - z0) < 1 ? 1 : 0);
      card([x0 + ox, y, z0 + oz], [x1 + ox, y, z1 + oz], [x1 + ox, y + 5, z1 + oz], [0.56, 0.43, 0.31]);
      card([x0 + ox, y, z0 + oz], [x1 + ox, y + 5, z1 + oz], [x0 + ox, y + 5, z0 + oz], [0.56, 0.43, 0.31]);
    }
  };
  fenceSide(-W.x, W.zFar, W.x, W.zFar); // behind it: the house
  fenceSide(W.x, W.zNear, W.x, W.zFar);
  fenceSide(-W.x, W.zNear, -W.x, W.zFar);
  fenceSide(-W.x, W.zNear, W.x, W.zNear);

  // --- The house, inside the yard in front of the far fence: siding, gable roof, windows with
  // white frames (kept well clear of the corners), and a front door with a porch roof and step.
  const H = BACKYARD_HOUSE;
  const hx0 = H.x - H.halfWidth,
    hx1 = H.x + H.halfWidth,
    hz = H.z,
    hd = H.depth,
    hh = H.height;
  b.useMaterial(0.8, 0, 0);
  b.box(hx0, -2, hz, hx1, hh, hz + hd, [0.86, 0.84, 0.76]); // walls
  // Gable roof (ridge runs left to right), overhanging the walls a little.
  const roof = [0.55, 0.28, 0.24],
    rx0 = hx0 - 40,
    rx1 = hx1 + 40,
    ry = hh + 190;
  card([rx0, hh, hz - 40], [rx1, hh, hz - 40], [rx1, ry, hz + hd / 2], roof);
  card([rx0, hh, hz - 40], [rx1, ry, hz + hd / 2], [rx0, ry, hz + hd / 2], roof);
  card([hx0, hh, hz], [hx0, ry, hz + hd / 2], [hx0, hh, hz + hd], [0.82, 0.8, 0.72]);
  card([hx1, hh, hz], [hx1, ry, hz + hd / 2], [hx1, hh, hz + hd], [0.82, 0.8, 0.72]);
  // Windows: four upstairs, two downstairs either side of the door, at least 90 from each corner.
  b.useMaterial(0.3, 0, 0);
  const win = (wx, wy, ww, wh) => {
    b.box(wx - 7, wy - 7, hz - 4, wx + ww + 7, wy + wh + 7, hz - 1, [0.96, 0.96, 0.94]);
    b.box(wx, wy, hz - 6, wx + ww, wy + wh, hz - 4, [0.32, 0.44, 0.56]);
    b.box(wx + ww / 2 - 3, wy, hz - 7, wx + ww / 2 + 3, wy + wh, hz - 5, [0.96, 0.96, 0.94]); // centre bar
  };
  for (const off of [-530, -330, 220, 420]) win(H.x + off, 165, 110, 95);
  for (const off of [-530, 420]) win(H.x + off, 40, 110, 85);
  // Front door in the middle: frame, door, knob, porch roof and a step.
  const dx0 = H.x - 55,
    dx1 = H.x + 55;
  b.box(dx0 - 10, -2, hz - 5, dx1 + 10, 215, hz - 1, [0.96, 0.96, 0.94]); // frame
  b.box(dx0, 12, hz - 8, dx1, 205, hz - 5, [0.72, 0.2, 0.18]); // red door
  b.box(dx0 + 10, 75, hz - 14, dx0 + 22, 87, hz - 8, [0.95, 0.8, 0.3]); // knob
  b.useMaterial(0.8, 0, 0);
  b.box(dx0 - 50, 235, hz - 70, dx1 + 50, 245, hz, [0.5, 0.26, 0.22]); // porch roof
  for (const px of [dx0 - 44, dx1 + 36])
    b.box(px, -2, hz - 66, px + 8, 235, hz - 58, [0.96, 0.96, 0.94]); // porch posts
  b.box(dx0 - 60, -2, hz - 70, dx1 + 60, 12, hz, [0.7, 0.68, 0.64]); // step

  // --- Two big trees behind the side fences (round leafy crowns from overlapping cones). ---
  const tree = (x, z, s) => {
    b.useMaterial(0.9, 0, 0);
    b.box(x - 30 * s, -2, z - 30 * s, x + 30 * s, 300 * s, z + 30 * s, [0.42, 0.31, 0.22]);
    const leaf = [0.24, 0.45, 0.2];
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2,
        r = (110 + rnd() * 60) * s;
      const cx = x + Math.cos(a) * r * 0.9,
        cz = z + Math.sin(a) * r * 0.6,
        cy = (300 + rnd() * 140) * s;
      b.cone(cx, cy, cz, (180 + rnd() * 60) * s, (260 + rnd() * 80) * s, jitter(leaf, 0.2), 9);
      b.cone(cx, cy, cz, (180 + rnd() * 60) * s, (-80 - rnd() * 40) * s, jitter(leaf, 0.2), 9);
    }
    b.cone(x, 420 * s, z, 230 * s, 330 * s, jitter(leaf, 0.15), 10);
  };
  tree(-W.x - 500, 900, 1.3);
  tree(W.x + 450, -300, 1.1);

  // --- Shrubs along the fence, so it does not run bare all the way round. ---
  const shrub = (x, z, s) => {
    b.useMaterial(0.9, 0, 0);
    const leaf = jitter([0.32, 0.56, 0.25], 0.2);
    // Round bushes: a few domes, each a stack of short cylinders narrowing toward the top.
    for (let k = 0; k < 2; k++) {
      const cx = x + (rnd() - 0.5) * 50 * s,
        cz = z + (rnd() - 0.5) * 24 * s,
        r = (26 + rnd() * 12) * s,
        c = jitter(leaf, 0.12);
      for (let i = 0; i < 4; i++) {
        const a0 = (i / 4) * (Math.PI / 2);
        b.cylinderY(cx, -2 + Math.sin(a0) * r * 1.1, cz, Math.cos(a0) * r + 2, (r * 1.1) / 4 + 1, c, 8);
      }
    }
  };
  for (let k = 0; k < 24; k++) {
    const t = rnd();
    if (k % 3 === 0) shrub(-W.x + 60 + t * (2 * W.x - 120), W.zNear + 50, 0.8 + rnd() * 0.5);
    else if (k % 3 === 1) shrub(-W.x + 50, W.zNear + 80 + t * (W.zFar - W.zNear - 160), 0.8 + rnd() * 0.5);
    else shrub(W.x - 50, W.zNear + 80 + t * (W.zFar - W.zNear - 160), 0.8 + rnd() * 0.5);
  }

  // --- A sandbox in the near corner, with a giant pail and spade (the kid's own toys). ---
  const sx = 1150,
    sz = -1180;
  b.useMaterial(0.8, 0, 0);
  b.box(sx - 160, -2, sz - 120, sx + 160, 14, sz - 108, [0.62, 0.47, 0.32]);
  b.box(sx - 160, -2, sz + 108, sx + 160, 14, sz + 120, [0.62, 0.47, 0.32]);
  b.box(sx - 160, -2, sz - 120, sx - 148, 14, sz + 120, [0.62, 0.47, 0.32]);
  b.box(sx + 148, -2, sz - 120, sx + 160, 14, sz + 120, [0.62, 0.47, 0.32]);
  b.box(sx - 148, -2, sz - 108, sx + 148, 8, sz + 108, [0.93, 0.83, 0.6]); // sand
  b.useMaterial(0.25, 0, 0);
  b.cylinderY(sx - 40, 8, sz - 10, 26, 40, [0.9, 0.2, 0.18], 14); // pail
  b.cylinderY(sx - 40, 46, sz - 10, 29, 4, [0.95, 0.3, 0.26], 14);
  b.box(sx + 30, 8, sz + 20, sx + 90, 12, sz + 44, [0.98, 0.8, 0.15]); // spade blade
  b.box(sx + 88, 10, sz + 29, sx + 150, 15, sz + 35, [0.2, 0.5, 0.85]); // spade handle
  return b.finish();
}
const backyardMesh = buildBackyardMesh();

// Draw the backyard first, with its own far plane and haze, then clear depth for the city.
function drawBackyard(view, aspect) {
  const proj = perspective((58 * Math.PI) / 180, aspect, 1, BACKYARD_FAR * 1.5);
  const vp = matMul(proj, view);
  gl.uniformMatrix4fv(loc.vp, false, vp);
  if (loc.fogRange) gl.uniform2f(loc.fogRange, BACKYARD_FOG[0], BACKYARD_FOG[1]);
  draw(backyardMesh, modelMatrix(0, 0, 0, 0), vp, [camera.x, camera.y, camera.z]);
  if (loc.fogRange) gl.uniform2f(loc.fogRange, 480, 1050);
  gl.clear(gl.DEPTH_BUFFER_BIT);
}
