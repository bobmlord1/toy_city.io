"use strict";
// =============================================================================
// src/start_screen.js (T-052)
// Start screen: pick the vehicle you start in. The world is drawn behind the card while you
// choose, with the camera slowly circling the selected vehicle like a toy-shop display.
// Browse with the arrow buttons, the arrow or A/D keys, or a swipe. The choice is remembered.
// Star ratings come from each vehicle's real handling numbers, so they stay true if T-031
// retunes the vehicles; the "good at" and "tricky" lines are written by hand below.
// =============================================================================

const START_VEHICLES = [
  {
    id: "starter",
    good: "Zippy and easy to steer. Great for tight turns!",
    tricky: "It is light, so big crashes bounce it around.",
  },
  {
    id: "pickup",
    good: "Fastest on a straight road, and it knocks crates flying.",
    tricky: "Slower to turn and to stop, and it slides in tight turns.",
  },
  {
    id: "semi",
    good: "Huge and heavy! Smashes crates in one big hit, barely notices a crash, and pulls a trailer.",
    tricky: "Slow to get going, and it needs lots of room to turn and stop.",
  },
];
const SHOWROOM_ORBIT_SPEED = 0.25; // radians per second
const SWIPE_MIN = 40; // pixels for a swipe to change vehicle

let startChoice = 0,
  showroomAngle = 0.6;
try {
  const saved = localStorage.getItem("toyCityVehicle");
  const i = START_VEHICLES.findIndex((s) => s.id === saved);
  if (i >= 0) startChoice = i;
} catch (e) {
  /* storage can be unavailable */
}
function startVehicle(i = startChoice) {
  return vehicles.find((v) => v.id === START_VEHICLES[i].id);
}

// Speed (pick-up plus top speed), Turning and Strength (weight and smashing power), 1 to 3 stars.
function startVehicleStars(v) {
  const list = START_VEHICLES.map((s) => vehicles.find((q) => q.id === s.id)).filter(Boolean);
  const rate = (get) => {
    const vals = list.map(get),
      lo = Math.min(...vals),
      hi = Math.max(...vals);
    return hi > lo ? 1 + Math.round((2 * (get(v) - lo)) / (hi - lo)) : 2;
  };
  return {
    speed: rate((q) => q.baseAccel / 6.4 + q.baseMaxSpeed / (23 * MPH_TO_MS)),
    turning: rate((q) => q.steerRate),
    strength: rate((q) => q.smashWeight || 1),
  };
}

function renderStartChoice() {
  const s = START_VEHICLES[startChoice],
    v = startVehicle();
  if (!v || !$("pickName")) return;
  $("pickName").textContent = v.name;
  const stars = startVehicleStars(v);
  for (const k of ["speed", "turning", "strength"]) {
    const el = $("pick-" + k);
    // Filled stars plus dimmed ones (a hollow star glyph looks filled in some fonts).
    el.innerHTML = "★".repeat(stars[k]) + '<span class="off">' + "★".repeat(3 - stars[k]) + "</span>";
    el.setAttribute("aria-label", stars[k] + " out of 3");
  }
  $("pickGood").textContent = s.good;
  $("pickTricky").textContent = s.tricky;
  const dots = $("pickDots");
  dots.innerHTML = START_VEHICLES.map((_, i) => `<span class="${i === startChoice ? "on" : ""}"></span>`).join("");
  $("pickCard").setAttribute("aria-label", "Vehicle " + (startChoice + 1) + " of " + START_VEHICLES.length + ": " + v.name);
}
function changeStartChoice(step) {
  if (started) return;
  startChoice = (startChoice + step + START_VEHICLES.length) % START_VEHICLES.length;
  try {
    localStorage.setItem("toyCityVehicle", START_VEHICLES[startChoice].id);
  } catch (e) {
    /* ignore */
  }
  renderStartChoice();
  sfx("click");
}

// Camera for the start screen: circles the chosen vehicle, gliding over when the choice changes.
function showroomCamera(dt) {
  const v = startVehicle();
  showroomAngle += dt * SHOWROOM_ORBIT_SPEED;
  const big = v.type === "semi";
  const h = Number.isFinite(v.y) ? v.y : driveSurfaceH(v.x, v.z);
  // Aim a little above the vehicle so it sits in the top half, clear of the card.
  // The semi is framed on the middle of the whole rig, trailer included.
  const cx = v.trailer ? (v.x + v.trailer.x) / 2 : v.x,
    cz = v.trailer ? (v.z + v.trailer.z) / 2 : v.z;
  const target = [cx, h + (big ? 2.4 : 1.1), cz];
  const r = big ? 21 : 8.5;
  const desired = [cx + Math.sin(showroomAngle) * r, h + (big ? 7.5 : 3.2), cz + Math.cos(showroomAngle) * r];
  const smooth = 1 - Math.exp(-Math.max(dt, 0.001) * 2.5);
  camera.x = lerp(camera.x, desired[0], smooth);
  camera.y = lerp(camera.y, desired[1], smooth);
  camera.z = lerp(camera.z, desired[2], smooth);
  // Frame the vehicle in the middle of the space left above the card (owner playtest: on an
  // iPhone the card covered it). freeTop is the share of the screen above the card.
  const card = $("startcard");
  const freeTop = card && window.innerHeight ? clamp(card.getBoundingClientRect().top / window.innerHeight, 0.25, 1) : 0.6;
  const dist = Math.hypot(camera.x - target[0], camera.y - target[1], camera.z - target[2]);
  const up = (0.5 - freeTop / 2) * 2 * dist * Math.tan((58 * Math.PI) / 360);
  target[1] -= up; // looking lower moves the vehicle up the screen
  return { target, desired };
}

// Called by the START button (core.js) just before play begins.
function applyStartVehicle() {
  const v = startVehicle();
  if (!v) return;
  for (const s of START_VEHICLES) {
    const q = vehicles.find((x) => x.id === s.id);
    if (q && q !== v) q.parked = true;
  }
  controlled = v;
  v.ai = false;
  v.parked = false;
  onFoot = false;
  player.x = v.x + 1.5;
  player.z = v.z;
}

renderStartChoice();
$("pickPrev").addEventListener("click", (e) => {
  e.stopPropagation();
  changeStartChoice(-1);
});
$("pickNext").addEventListener("click", (e) => {
  e.stopPropagation();
  changeStartChoice(1);
});
window.addEventListener("keydown", (e) => {
  if (started) return;
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") changeStartChoice(-1);
  else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") changeStartChoice(1);
  else if (e.key === "Enter" && !$("startbtn").disabled) $("startbtn").click();
});
{
  // Swipe left or right anywhere on the start screen.
  let sx = null,
    sy = 0;
  const cover = $("startcover");
  cover.addEventListener("pointerdown", (e) => {
    sx = e.clientX;
    sy = e.clientY;
  });
  cover.addEventListener("pointerup", (e) => {
    if (sx === null) return;
    const dx = e.clientX - sx,
      dy = e.clientY - sy;
    sx = null;
    if (Math.abs(dx) >= SWIPE_MIN && Math.abs(dx) > Math.abs(dy) * 1.3) changeStartChoice(dx < 0 ? 1 : -1);
  });
  cover.addEventListener("pointercancel", () => (sx = null));
}
