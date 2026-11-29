"use strict";
// =============================================================================
// src/main.js
// Frame loop and startup (marks engine ready).
// Must load LAST.
// =============================================================================

function frame(t) {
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
