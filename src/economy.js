"use strict";
// =============================================================================
// src/economy.js
// Cash, crash rewards, tuning pad, upgrade costs and purchases.
// Candidate to be reshaped when real goals/rewards are designed (see DESIGN.md).
// =============================================================================

let cash = 0;
let paidUpgradeCount = 0; // session-wide progress; vehicle upgrades remain vehicle-specific
const UPGRADE_PRICE_BASE = { speed: 100, acceleration: 120, impact: 150 };
const UPGRADE_PRICE_GROWTH = { speed: 1.18, acceleration: 1.18, impact: 1.17 };
function progressionMultiplier() {
  if (paidUpgradeCount >= 12) return 2.5;
  if (paidUpgradeCount >= 9) return 2.1;
  if (paidUpgradeCount >= 6) return 1.7;
  if (paidUpgradeCount >= 3) return 1.35;
  return 1;
}
function scaledReward(amount) {
  return Math.round(amount * progressionMultiplier());
}
let previousCrashContacts = new Set(),
  currentCrashContacts = null;
function nextUpgradeCost(v, tier = "speed") {
  const level =
    tier === "acceleration"
      ? v.accelerationLevel
      : tier === "impact"
        ? v.impactLevel
        : v.topSpeedLevel;
  const base = UPGRADE_PRICE_BASE[tier] || UPGRADE_PRICE_BASE.speed;
  const growth = UPGRADE_PRICE_GROWTH[tier] || UPGRADE_PRICE_GROWTH.speed;
  return Math.round((base * Math.pow(growth, level)) / 5) * 5;
}
// The counter text is rolled up to the new total by updateFeedback() (feedback.js, T-027).
function updateCashUI() {
  if (typeof updateFeedback !== "function") $("cash").textContent = "$" + Math.floor(cash).toLocaleString("en-US");
}
// Single entry point for cash that does not come from crashes (activities use this).
// Returns what was actually paid (after the reward multiplier); label goes on the cash chip.
function awardCash(amount, label = "REWARD") {
  const paid = scaledReward(amount);
  sfx("coins_big", 0.7);
  cash += paid;
  updateCashUI();
  cashBump();
  rewardPop(paid, label);
  return paid;
}
// T-050: one surface (a building, or a pair of vehicles) pays a crash bonus at most once per
// CRASH_REWARD_COOLDOWN seconds. Ramming the same wall over and over paid about $738 a minute.
// The crash sound still plays on every new hit. Times use the game clock (eventClock).
const CRASH_REWARD_COOLDOWN = 8;
const crashRewardPaidAt = new Map(); // surface key -> eventClock of the last payout
function crashSurfaceKey(key) {
  // The cab ("building:<vehicle>:<box>") and the trailer ("trailer-building:<box>") share a wall.
  const m = /^(?:trailer-)?building:(?:[^:]+:)?(.+)$/.exec(key);
  if (m) return "building:" + m[1];
  return key.replace(/^trailer-vehicle:/, "vehicle-pair:");
}
function registerCrashReward(key, impact) {
  if (!currentCrashContacts) return;
  // Smashable props pay only when destroyed. Do not reward low-speed pushing or
  // repeated prop contact here; damageProp owns the single break payout.
  if (typeof key === "string" && (key.startsWith("prop:") || key.startsWith("trailer-prop:"))) return;
  currentCrashContacts.add(key);
  if (previousCrashContacts.has(key) || onFoot || !controlled || impact < 2.25) return;
  playCrashSound(impact);
  const surface = crashSurfaceKey(key);
  const last = crashRewardPaidAt.get(surface);
  if (last !== undefined && eventClock - last < CRASH_REWARD_COOLDOWN) return;
  crashRewardPaidAt.set(surface, eventClock);
  const payout = clamp(Math.round(impact * 7.5), 8, 45);
  cash += payout;
  updateCashUI();
  sfx("coin", 0.5);
  cashBump();
  rewardPop(payout, "CRASH");
}
// One upgrade level for a vehicle. Used by the tuning pad and by the Reward Ring event.
function applyUpgrade(v, tier) {
  if (tier === "speed") {
    v.topSpeedLevel++;
    v.maxSpeed += 5 * MPH_TO_MS;
  } else if (tier === "acceleration") {
    v.accelerationLevel++;
    v.accel = v.baseAccel * Math.pow(1.15, v.accelerationLevel);
  } else if (tier === "impact") {
    v.impactLevel++;
    v.impactMultiplier = Math.pow(1.2, v.impactLevel);
  }
}
// T-059: there are several tuning pads (tuningPads in world_config.js); each check finds which one.
function padAt(x, z) {
  return (
    tuningPads.find((p) => Math.abs(x - p.ramp.x) < p.acceptHalfX && z > p.acceptZ0 && z < p.acceptZ1) || null
  );
}
function atUpgradePad() {
  if (onFoot || !controlled) return false;
  return !!padAt(controlled.x, controlled.z);
}
// ---------------------------------------------------------------------------
// T-043: gentle help to stop on the gold pad, and a close button for the panel.
// The assist only works while the player is coasting slowly near the pad: any gas, reverse,
// boost, or arriving fast (jumping the ramp) switches it off, so it never traps the car.
// ---------------------------------------------------------------------------
const PAD_ASSIST_MAX_SPEED = 12; // m/s (27 mph); faster coasting cars pass through untouched
const PAD_ASSIST_PULL = 1.4; // m/s^2 per unit of distance from the pad center
const PAD_ASSIST_MAX_PULL = 2.2; // m/s^2
const PAD_ASSIST_REST_RADIUS = 2.2; // most of the pad: the car stops where it is (pad is about 2.9 each way)
const PAD_ASSIST_SIDE_RATE = 0.7; // units/s sideways drift toward the center line
const PAD_ASSIST_DAMPING = 1.6; // 1/s slowing everywhere in range...
const PAD_ASSIST_DAMPING_CENTER = 2.6; // ...plus up to this much more near the center
for (const p of tuningPads) p.center = { x: p.ramp.x, z: p.centerZ }; // middle of the area atUpgradePad() accepts
const padCenter = tuningPads[0].center; // the original pad
let upgradePanelDismissed = false;
// Floating arrow over the tuning pad (owner playtest 2026-11-28: the pad did not say what it was).
// A chunky green arrow pointing up ("upgrade") with a white outline, bobbing and turning. It hides
// while you are parked on the pad, where the upgrade panel takes over.
const UPGRADE_ARROW_HEIGHT = 3.6; // above the pad deck
const upgradeArrowMesh = (() => {
  // A thick flat arrow (it turns, so you see its shape most of the time): bright "level up"
  // green with a white outline layer behind it so it reads against sky and buildings.
  const b = new MeshBuilder();
  const prism = (w, h, shaftW, shaftH, d, color) => {
    b.box(-shaftW / 2, 0, -d, shaftW / 2, shaftH, d, color); // shaft
    const y0 = shaftH,
      y1 = shaftH + h;
    for (const z of [-d, d]) b.tri([-w / 2, y0, z], [w / 2, y0, z], [0, y1, z], color); // head faces
    b.quad([-w / 2, y0, -d], [w / 2, y0, -d], [w / 2, y0, d], [-w / 2, y0, d], color, [0, -1, 0]); // head underside
    b.quad([-w / 2, y0, -d], [-w / 2, y0, d], [0, y1, d], [0, y1, -d], color); // sloped sides
    b.quad([w / 2, y0, d], [w / 2, y0, -d], [0, y1, -d], [0, y1, d], color);
  };
  b.useMaterial(0.32, 0, 0);
  prism(2.5, 1.5, 0.95, 1.5, 0.22, [0.36, 0.9, 0.32]);
  prism(2.95, 1.78, 1.35, 1.5, 0.14, [0.98, 0.98, 0.95]); // outline, a little bigger and thinner
  return b.finish();
})();
function drawUpgradeArrow(vp) {
  const parked =
    !onFoot && controlled && Math.hypot(controlled.vx, controlled.vz) < 1.2 ? padAt(controlled.x, controlled.z) : null;
  const t = performance.now() / 1000;
  for (const p of tuningPads) {
    if (p === parked) continue;
    const c = p.center;
    const deck = terrainH(c.x, c.z) + rampProfile(c.x, c.z);
    const y = deck + UPGRADE_ARROW_HEIGHT + Math.sin(t * 2.4) * 0.35;
    draw(upgradeArrowMesh, modelMatrix(c.x, y, c.z, t * 1.2, 1.6), vp, [camera.x, camera.y, camera.z]);
  }
}
function padNear(v) {
  return (
    (v && tuningPads.find((p) => Math.abs(v.x - p.ramp.x) < p.panelHalfX && v.z > p.panelZ0 && v.z < p.panelZ1)) ||
    null
  );
}
function nearUpgradePad(v) {
  return !!padNear(v);
}
// The assist area starts at the top of the ramp (a little before the panel appears), so a car
// that rolls slowly over the crest is helped onto the pad sooner.
function padAssistFor(v) {
  return tuningPads.find((p) => Math.abs(v.x - p.ramp.x) < p.panelHalfX && v.z > p.ramp.crestZ && v.z < p.panelZ1) || null;
}
function inPadAssistArea(v) {
  return !!padAssistFor(v);
}
function upgradePadAssist(v, dt, driving) {
  if (driving || onFoot || v !== controlled || v.grounded === false || upgradePanelDismissed) return;
  const pad = padAssistFor(v);
  if (!pad || Math.hypot(v.vx, v.vz) > PAD_ASSIST_MAX_SPEED) return;
  const dx = pad.center.x - v.x,
    dz = pad.center.z - v.z,
    d = Math.hypot(dx, dz);
  // No pull once close to the center, so the car comes to rest instead of creeping.
  const pull = Math.min(PAD_ASSIST_MAX_PULL, PAD_ASSIST_PULL * Math.max(0, d - PAD_ASSIST_REST_RADIUS));
  if (d > 1e-3) {
    v.vx += (dx / d) * pull * dt;
    v.vz += (dz / d) * pull * dt;
  }
  // Cars barely slide sideways, so the sideways part is a slow direct drift.
  const side = clamp(dx, -PAD_ASSIST_SIDE_RATE * dt, PAD_ASSIST_SIDE_RATE * dt);
  v.x += side;
  const damping = PAD_ASSIST_DAMPING + PAD_ASSIST_DAMPING_CENTER * (1 - Math.min(d / 4, 1));
  const keep = Math.exp(-damping * dt);
  v.vx *= keep;
  v.vz *= keep;
}
function dismissUpgradePanel() {
  upgradePanelDismissed = true;
  $("upgradePanel").classList.remove("show");
}
function refreshUpgradePanel() {
  const panel = $("upgradePanel"),
    speedButton = $("upgradeButton"),
    accelButton = $("accelerationButton"),
    impactButton = $("impactButton");
  const near = !onFoot && nearUpgradePad(controlled);
  if (!near) {
    upgradePanelDismissed = false; // closing lasts until the car leaves the pad area
    panel.classList.remove("show");
    return;
  }
  if (upgradePanelDismissed) {
    panel.classList.remove("show");
    return;
  }
  panel.classList.add("show");
  const onPad = atUpgradePad(),
    speed = Math.hypot(controlled.vx, controlled.vz);
  const currentMph = Math.round(controlled.maxSpeed * MPH_PER_MS),
    nextMph = currentMph + 5;
  const speedCost = nextUpgradeCost(controlled, "speed"),
    accelCost = nextUpgradeCost(controlled, "acceleration"),
    impactCost = nextUpgradeCost(controlled, "impact");
  const nextAccel = controlled.accel * 1.15;
  $("upgradeTitle").textContent = controlled.name + " · Top Speed";
  $("upgradeDetails").textContent = onPad
    ? `Current: ${currentMph} MPH  →  Next: ${nextMph} MPH. Upgrades belong to this vehicle.`
    : `Drive onto the gold pad in the flat middle of the blue ramp. Current top speed: ${currentMph} MPH.`;
  if (!onPad) {
    speedButton.disabled = true;
    speedButton.textContent = "DRIVE ONTO THE GOLD PAD";
  } else if (speed > 1.2) {
    speedButton.disabled = true;
    speedButton.textContent = "STOP TO UPGRADE";
  } else if (cash < speedCost) {
    speedButton.disabled = true;
    speedButton.textContent = `TOP SPEED +5 MPH · $${speedCost} (NEED $${speedCost - cash})`;
  } else {
    speedButton.disabled = false;
    speedButton.textContent = `UPGRADE TOP SPEED +5 MPH · $${speedCost}`;
  }
  $("accelerationDetails").textContent = onPad
    ? `Current acceleration: ${controlled.accel.toFixed(1)} m/s²  →  ${nextAccel.toFixed(1)} m/s² (+15%).`
    : `Second tier: improve throttle response and acceleration by 15% per level.`;
  if (!onPad) {
    accelButton.disabled = true;
    accelButton.textContent = "DRIVE ONTO THE GOLD PAD";
  } else if (speed > 1.2) {
    accelButton.disabled = true;
    accelButton.textContent = "STOP TO UPGRADE";
  } else if (cash < accelCost) {
    accelButton.disabled = true;
    accelButton.textContent = `ACCELERATION +15% · $${accelCost} (NEED $${accelCost - cash})`;
  } else {
    accelButton.disabled = false;
    accelButton.textContent = `UPGRADE ACCELERATION +15% · $${accelCost}`;
  }
  $("impactDetails").textContent = onPad
    ? `Current impact power: ×${controlled.impactMultiplier.toFixed(2)}. Each level improves collision force and prop damage by 20%.`
    : `Third tier: stronger ramming impacts and more effective destruction of toy props.`;
  if (!onPad) {
    impactButton.disabled = true;
    impactButton.textContent = "DRIVE ONTO THE GOLD PAD";
  } else if (speed > 1.2) {
    impactButton.disabled = true;
    impactButton.textContent = "STOP TO UPGRADE";
  } else if (cash < impactCost) {
    impactButton.disabled = true;
    impactButton.textContent = `IMPACT POWER +20% · $${impactCost} (NEED $${impactCost - cash})`;
  } else {
    impactButton.disabled = false;
    impactButton.textContent = `UPGRADE IMPACT POWER +20% · $${impactCost}`;
  }
}
function purchaseTopSpeedUpgrade() {
  if (!atUpgradePad()) {
    showMessage("Drive onto the gold tuning pad in the flat middle of the ramp.", 2200);
    return;
  }
  if (Math.hypot(controlled.vx, controlled.vz) > 1.2) {
    showMessage("Come to a complete stop before tuning.", 2200);
    return;
  }
  const cost = nextUpgradeCost(controlled, "speed");
  if (cash < cost) {
    showMessage("Not enough cash yet. Use the ramps and crash into props, traffic or buildings to earn more.", 2200);
    return;
  }
  cash -= cost;
  sfx("upgrade", 0.8);
  paidUpgradeCount++;
  applyUpgrade(controlled, "speed");
  updateCashUI();
  sayBig(`UPGRADED!  ${controlled.name} top speed ${Math.round(controlled.maxSpeed * MPH_PER_MS)} MPH`, 2200);
  refreshUpgradePanel();
}
function purchaseAccelerationUpgrade() {
  if (!atUpgradePad()) {
    showMessage("Drive onto the gold tuning pad in the flat middle of the ramp.", 2200);
    return;
  }
  if (Math.hypot(controlled.vx, controlled.vz) > 1.2) {
    showMessage("Come to a complete stop before tuning.", 2200);
    return;
  }
  const cost = nextUpgradeCost(controlled, "acceleration");
  if (cash < cost) {
    showMessage("Not enough cash yet. Try the stunt ramps for airtime bonuses.", 2200);
    return;
  }
  cash -= cost;
  sfx("upgrade", 0.8);
  paidUpgradeCount++;
  applyUpgrade(controlled, "acceleration");
  updateCashUI();
  sayBig(`UPGRADED!  ${controlled.name} acceleration +15%`, 2200);
  refreshUpgradePanel();
}
$("upgradeButton").addEventListener("click", purchaseTopSpeedUpgrade);
$("accelerationButton").addEventListener("click", purchaseAccelerationUpgrade);
function purchaseImpactUpgrade() {
  if (!atUpgradePad()) {
    showMessage("Drive onto the gold tuning pad in the flat middle of the ramp.", 2200);
    return;
  }
  if (Math.hypot(controlled.vx, controlled.vz) > 1.2) {
    showMessage("Come to a complete stop before tuning.", 2200);
    return;
  }
  const cost = nextUpgradeCost(controlled, "impact");
  if (cash < cost) {
    showMessage("Not enough cash yet. Smash crates and barrels or earn airtime bonuses.", 2200);
    return;
  }
  cash -= cost;
  sfx("upgrade", 0.8);
  paidUpgradeCount++;
  applyUpgrade(controlled, "impact");
  updateCashUI();
  sayBig(`UPGRADED!  ${controlled.name} impact power ×${controlled.impactMultiplier.toFixed(2)}`, 2200);
  refreshUpgradePanel();
}
$("impactButton").addEventListener("click", purchaseImpactUpgrade);
updateCashUI();

// Close button (X) on the tuning panel, and Escape on a keyboard.
$("upgradeClose").addEventListener("click", (e) => {
  e.preventDefault();
  dismissUpgradePanel();
});
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && $("upgradePanel").classList.contains("show")) dismissUpgradePanel();
});
