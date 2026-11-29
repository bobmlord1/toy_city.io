"use strict";
// =============================================================================
// src/main.js
// Frame loop and startup (marks engine ready).
// Must load LAST.
// =============================================================================

// T-060: on 120 Hz screens (newer iPads and phones), draw every other display frame, about 60 a
// second: as smooth as a 60 Hz screen, with roughly half the battery use and heat. 60 and 90 Hz
// screens draw every frame. The display rate is a running average of the frame interval.
const HIGH_REFRESH_INTERVAL_MS = 10;
let displayIntervalMs = 16.7,
  lastDisplayTime = 0,
  skipThisFrame = false;
function frameCapSkips(t) {
  const interval = t - lastDisplayTime; // ignore odd timestamps (zero or backwards) and long pauses
  if (lastDisplayTime && interval > 0) displayIntervalMs += (Math.min(interval, 50) - displayIntervalMs) * 0.05;
  lastDisplayTime = t;
  if (displayIntervalMs >= HIGH_REFRESH_INTERVAL_MS) return false;
  skipThisFrame = !skipThisFrame;
  return skipThisFrame;
}
function frame(t) {
  if (frameCapSkips(t)) {
    requestAnimationFrame(frame);
    return;
  }
  if (!started) {
    // T-052: before START, draw the world behind the start card, circling the chosen vehicle.
    try {
      const dt = Math.min(0.04, (t - (lastTime || t)) / 1000 || 0.016);
      lastTime = t;
      if (engineReady) drawWorld(dt);
    } catch (error) {
      /* the start screen still works without the backdrop */
    }
    requestAnimationFrame(frame);
    return;
  }
  try {
    const dt = Math.min(0.04, (t - (lastTime || t)) / 1000 || 0.016);
    lastTime = t;
    updatePhysics(dt);
    updateActivities(dt);
    updateEvents(dt);
    updateUnstuck(dt);
    updateAudio(dt);
    drawWorld(dt);
    updateUI();
    drawMap();
    requestAnimationFrame(frame);
  } catch (error) {
    showFatalError(
      "The game stopped while running",
      error && error.message ? error.message : String(error),
    );
  }
}
engineReady = true;
$("startbtn").disabled = false;
$("startbtn").textContent = "START DRIVING";
requestAnimationFrame(frame);
say("");
