"use strict";
// =============================================================================
// src/core.js
// Canvas, WebGL context, start button, fatal-error screen, tiny math helpers.
// Must load FIRST. Sets TOY_CITY_FATAL and stops the loader if WebGL is unavailable.
// =============================================================================

const canvas = document.getElementById("game");
const gl =
  canvas.getContext("webgl", {
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  }) || canvas.getContext("experimental-webgl", { antialias: true, alpha: false });
if (!gl) {
  document.getElementById("startcard").innerHTML =
    "<h1>3D graphics unavailable</h1><p>This browser could not start WebGL. Try opening this file in a current version of Safari, Chrome, Firefox or Edge with hardware acceleration enabled.</p>";
  window.TOY_CITY_FATAL = true;
  throw new Error("WebGL unavailable");
}
const $ = (id) => document.getElementById(id);
let started = false;
let engineReady = false;
let fatalShown = false;
function showFatalError(title, detail, advice = null, offerReload = false) {
  // Keep the first error on screen: it is the cause. Later ones are usually knock-on errors
  // (for example code looking for the start button the error card just replaced).
  if (fatalShown) return;
  fatalShown = true;
  window.TOY_CITY_FATAL = true; // the loader stops loading further scripts
  started = false;
  const cover = $("startcover");
  const card = $("startcard");
  cover.style.display = "flex";
  card.replaceChildren();
  const heading = document.createElement("h1");
  heading.textContent = title;
  const message = document.createElement("p");
  message.textContent = detail || "The browser could not initialize the 3D game.";
  const adviceEl = document.createElement("p");
  adviceEl.className = "small";
  adviceEl.textContent =
    advice ||
    "Try a current desktop browser with hardware acceleration and WebGL enabled. Reload this file after changing browser settings.";
  card.append(heading, message, adviceEl);
  if (offerReload) {
    const button = document.createElement("button");
    button.id = "reloadbtn";
    button.textContent = "Reload";
    button.addEventListener("click", () => location.reload());
    card.append(button);
  }
}
// T-062: older phones can drop the 3D graphics when short of memory (WebGL "context lost"). The
// picture would just freeze, so say what happened and offer a one-tap reload instead.
canvas.addEventListener("webglcontextlost", (event) => {
  event.preventDefault();
  showFatalError(
    "Toy City needs a quick restart",
    "The phone paused the 3D graphics. This can happen on older phones when lots of apps are open.",
    "Tap Reload to jump back in. Closing other apps or Safari tabs can help.",
    true,
  );
});
window.addEventListener("error", (event) => {
  showFatalError(
    "The game could not start",
    event.message || "A graphics or JavaScript initialization error occurred.",
  );
});
window.addEventListener("unhandledrejection", (event) => {
  showFatalError(
    "The game could not start",
    String(event.reason || "An unexpected startup error occurred."),
  );
});
$("startbtn").addEventListener("click", () => {
  if (!engineReady) {
    say("The 3D world is still initializing. Please wait a moment.");
    return;
  }
  if (typeof applyStartVehicle === "function") applyStartVehicle(); // T-052 vehicle choice
  $("startcover").style.display = "none";
  started = true;
  canvas.focus();
  // (T-064: no "Your car is ready" message any more; the owner asked for it to go.)
});
const vehicleNameEl = $("vehicleName"),
  speedEl = $("speed"),
  hintEl = $("hint"),
  messageEl = $("message");
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const hypot = Math.hypot;
const V3 = (x = 0, y = 0, z = 0) => [x, y, z];
const normalize = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
