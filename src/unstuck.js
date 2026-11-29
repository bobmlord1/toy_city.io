"use strict";
// =============================================================================
// src/unstuck.js (T-054)
// "Get unstuck" button. It stays hidden during normal play and only appears when the car has
// not really moved for UNSTUCK_AFTER seconds while the player keeps trying to drive (gas,
// reverse or steering held for at least UNSTUCK_TRYING of that time), so stopping on purpose
// never brings it up. Pressing it (or R) puts the car on the nearest street, in a free spot,
// facing along the street the way it was roughly pointing.
// Times use the frame dt (not the wall clock), so the smoke test can drive it.
// =============================================================================

const UNSTUCK_AFTER = 4; // seconds without real movement...
const UNSTUCK_TRYING = 1.5; // ...of which at least this long trying to drive
const UNSTUCK_MOVE = 1.5; // units: moving this far from the last spot counts as moving
const UNSTUCK_LANE = 3.5; // units right of the street centre line (the right-hand lane)

const unstuck = { x: 0, z: 0, still: 0, trying: 0, vehicle: null, showing: false };

function updateUnstuck(dt) {
  const v = !onFoot && controlled ? controlled : null;
  if (!v || v !== unstuck.vehicle || Math.hypot(v.x - unstuck.x, v.z - unstuck.z) > UNSTUCK_MOVE) {
    unstuck.vehicle = v;
    if (v) {
      unstuck.x = v.x;
      unstuck.z = v.z;
    }
    unstuck.still = 0;
    unstuck.trying = 0;
  } else {
    unstuck.still += dt;
    if (v.tryingToDrive) unstuck.trying += dt;
  }
  const show = !!v && unstuck.still >= UNSTUCK_AFTER && unstuck.trying >= UNSTUCK_TRYING;
  if (show !== unstuck.showing) {
    unstuck.showing = show;
    const el = $("unstuckBtn");
    if (el) el.classList.toggle("show", show);
  }
}

// The nearest point on any street centre line, and that street's direction.
function nearestStreetSpot(x, z) {
  let best = null;
  const lim = PLAY_LIMIT - 10;
  for (const L of streetLines) {
    const cands = [
      { x: L, z: clamp(z, -lim, lim), dir: [0, 1] }, // street running along z
      { x: clamp(x, -lim, lim), z: L, dir: [1, 0] }, // street running along x
    ];
    for (const c of cands) {
      const d = Math.hypot(c.x - x, c.z - z);
      if (!best || d < best.d) best = { ...c, d };
    }
  }
  return best;
}
function spotIsFree(x, z, self) {
  for (const o of vehicles) {
    if (o === self) continue;
    if (Math.hypot(o.x - x, o.z - z) < 7) return false;
    if (o.trailer && Math.hypot(o.trailer.x - x, o.trailer.z - z) < 8) return false;
  }
  return true;
}
function getUnstuck() {
  const v = !onFoot && controlled ? controlled : null;
  if (!v) return false;
  const s = nearestStreetSpot(v.x, v.z);
  // Face along the street the way the car was roughly pointing, and drive in the right-hand lane.
  const f = vehicleForward(v);
  const sign = f[0] * s.dir[0] + f[1] * s.dir[1] >= 0 ? 1 : -1;
  const fx = s.dir[0] * sign,
    fz = s.dir[1] * sign;
  const rx = fz,
    rz = -fx; // right-hand side of the direction of travel
  let x = s.x + rx * UNSTUCK_LANE,
    z = s.z + rz * UNSTUCK_LANE;
  // Slide along the street until the spot is clear of other vehicles.
  const lim = PLAY_LIMIT - 10;
  for (let k = 0; k < 24 && !spotIsFree(x, z, v); k++) {
    const step = (k % 2 ? -1 : 1) * 9 * Math.ceil((k + 1) / 2);
    x = clamp(s.x + rx * UNSTUCK_LANE + fx * step, -lim, lim);
    z = clamp(s.z + rz * UNSTUCK_LANE + fz * step, -lim, lim);
  }
  v.x = x;
  v.z = z;
  v.yaw = Math.atan2(fx, fz);
  v.vx = v.vz = 0;
  v.vy = 0;
  v.yawRate = 0;
  v.pitch = v.roll = 0;
  v.y = driveSurfaceH(x, z) + 0.04;
  v.grounded = true;
  if (v.trailer) {
    const t = v.trailer;
    t.x = x - fx * 6.35;
    t.z = z - fz * 6.35;
    t.yaw = v.yaw;
    t.vx = t.vz = 0;
    t.yawRate = 0;
    t.y = driveSurfaceH(t.x, t.z) + 0.04;
  }
  unstuck.vehicle = null; // resets the timer
  updateUnstuck(0);
  sfx("door");
  say("Back on the road!", 1400);
  return true;
}
if ($("unstuckBtn"))
  $("unstuckBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    getUnstuck();
  });
window.addEventListener("keydown", (e) => {
  if (started && (e.key === "r" || e.key === "R") && !e.repeat && unstuck.showing) getUnstuck();
});
