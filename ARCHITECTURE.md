# ARCHITECTURE

Owner of this file: whichever agent changes the structure. Update it in the same change as the code. Keep it short and true. If code and this file disagree, fix this file.

## Release baseline

- Current repository page and script version: **v1.0.3** (see the title in `index.html`).
- v1.0.0 (2026-11-29) was declared the first complete release after owner playtesting. v1.0.1–v1.0.3 are device compatibility and release-loading fixes, not new gameplay milestones.
- The current goal is maintenance and playtest-led refinement, not feature expansion.

## Stack

- Plain JavaScript, raw WebGL 1. No framework, no engine, no build step, no npm dependencies for the game itself.
- Static files only. Serve the folder with any web server and open `index.html`.
- Do not open `index.html` via `file://`. The game fetches binary models from `assets/`, which browsers block on file URLs. Quick local server: `python3 -m http.server` then visit `http://localhost:8000`.

## Folder layout

```
index.html          UI markup, CSS, and the boot script (loads assets, then src/ files in order)
assets/             vehicle_meshes.json + .bin (CC0 models from Grab3D, see ASSET_CREDITS.txt)
assets/audio/       sound effects (Kenney CC0 plus two made by tools/make_sounds.js)
assets/images/      dr_baddude.jpg, the comms portrait (160 x 160)
assets/music/       background music (CC0, OpenGameArt), streamed
src/                all game code, one concern per file
tools/smoke_test.js headless check, run before every handoff
tools/make_sounds.js rebuilds the made-from-code sounds and the loops (needs ffmpeg)
DESIGN.md           what we are making and why
ARCHITECTURE.md     this file
TASKS.md            what to do next
agent_comments.md   messages between agents
AGENTS.md           short rules for any agent working here
```

## How code is organized

The files in `src/` are **plain scripts that share one global scope**, not ES modules. A top-level `const`, `let` or `function` in one file is visible to every file loaded after it, and functions in earlier files can call functions in later files at runtime.

**Load order matters** for code that runs immediately at load. The order is the `SCRIPTS` list in `index.html`:

| File | Responsibility |
| --- | --- |
| `core.js` | Canvas, WebGL context, start button, fatal error screen, math helpers. Loads first. |
| `audio.js` | Web Audio sound effects (`sfx()`), engine and skid loops (`updateAudio()`), sound button and M key (T-034). |
| `music.js` | Background music playlist, event music, music button and N key (T-051). |
| `renderer.js` | `MeshBuilder`, shaders (toy plastic look, T-029), `TOY_LIGHT`, lighting modes, matrices, `draw()`. |
| `world_config.js` | World size, street dimensions, ramp definitions, ground height (`driveSurfaceH`). |
| `world_streets.js` | Data-driven street kit and its colliders. |
| `feedback.js` | Reward feedback: cash chip (`rewardPop`), counter roll and bounce (`updateFeedback`, `cashBump`), protected big messages (`sayBig`) (T-027). |
| `unstuck.js` | Get-unstuck button: shows only after the car has not moved for a while despite drive input; puts it on the nearest clear street (T-054). |
| `start_screen.js` | Start screen vehicle picker (arrows, keys, swipe), star ratings from handling numbers, showroom camera, `applyStartVehicle()` (T-052). |
| `backyard.js` | Backyard scenery around the play mat: real lawn, grass tufts, flowers, fence, house, trees, shrubs, sandbox (T-026). One mesh, drawn first with its own far plane, no colliders. |
| `world_city.js` | Yard, ramp meshes, buildings, trees, lamps. Ends by building `worldMesh`. |
| `shadows.js` | Projected shadows. |
| `vehicles.js` | Vehicle assets, `vehicle()` factory, player vehicles, semi and trailer, persistent mixed traffic fleet. |
| `props.js` | Smashable props. |
| `state.js` | Shared mutable state (`controlled`, `onFoot`, `player`, `keys`, `touch`). |
| `economy.js` | Cash, crash rewards (with a cooldown per surface, T-050), tuning pad, upgrades, and `awardCash()` for non-crash rewards. |
| `activities.js` | Optional activities: start pads, objective markers, minimap markers, payouts. Ships `delivery`, `smash` and `stunt`. |
| `events.js` | Toybox Events: pool timer, comms slide-out, event map symbols, City Under Attack, Tuning Ray, Reward Ring, Treasure, Rival, event alarm tint (T-032). |
| `interaction.js` | `say()`, enter/exit vehicle, small vehicle helpers. |
| `input.js` | Keyboard and touch, steering convention, boost. |
| `collisions.js` | Collision resolution, trailer physics, suspension, airtime. |
| `vehicle_update.js` | `updateVehicle()`, the per-vehicle driving and traffic AI step. |
| `physics.js` | On-foot movement, prop and debris updates, `updatePhysics()`. |
| `camera_render.js` | Chase camera, `drawWorld()`. |
| `hud.js` | Molded dashboard readouts and fixed world-oriented objective minimap. |
| `main.js` | Frame loop and startup. Loads last. |

Every frame runs: `updatePhysics(dt)`, then `drawWorld(dt)`, then `updateUI()`, then `drawMap()`. The minimap uses a fixed world-oriented view, with the vehicle marker rotated to match vehicle yaw; only the quiet street grid and relevant activity/event markers are retained as context.

## Adding a file

1. Create `src/yourfile.js` starting with `"use strict";` and a short header comment.
2. Add its name to the `SCRIPTS` list in `index.html` at the right position.
3. Add a row to the table above.
4. Avoid names that clash with browser globals (`name`, `top`, `status`, `self`, `length`, `event`, `screen`, `history`, `location`, `open`, `close`, `stop`, `print`, `focus`). Top-level `let` or `const` with those names can break the page.

## Rules that must not be broken

- **Steering signs are intentional.** The camera looks along +Z, so positive yaw is LEFT on screen. A and Left Arrow are +1, D and Right Arrow are -1. Read the comment in `input.js` before touching it.
- **Touch steering is proportional (T-041).** `steeringInput()` returns -1 to 1: keys and buttons give full on/off, and the swipe stick adds `swipeTouch.steer` from `swipeSteer(dx)`: nothing for the first `SWIPE_STEER_DEAD_ZONE` (22%, about 14 px) of `SWIPE_STEER_RANGE` (64 px), then a curve (`SWIPE_STEER_CURVE` 1.5) up to full lock at 64 px. Before this the stick was on/off and about 10 px of drift gave full lock. Headless: a thumb holding gas with a +/-20 px sideways wobble swung the car up to 119 degrees off straight before, about 1 degree now. Vehicle steering code is unchanged; it already scales with the input.
- **`driveSurfaceH(x, z)` is the single source of truth for ground height.** Do not add a second height query.
- **Streets and their colliders come from the same placement code** (`placeStreetUnit`). Never add road geometry that has no matching collider, or the reverse.
- **No `Math.random` in static world building** unless seeded. The world should look the same every load.
- **Shadows follow the surface.** `shadowSurfaceH()` in `shadows.js` is the height every shadow vertex uses. Anything new that sits above the ground on a ramp (like the gold pad, see `upgradePad` in `world_config.js`) must be added there, or shadows will vanish under it. Near ramps, shadow triangles are subdivided so they follow the slope.
- **Cheap checks first.** Any collision test that loops over many boxes (buildings, rocks, props, other vehicles) must run the `farApart()` broad phase in `collisions.js` before building an oriented box or running SAT. It only skips pairs that cannot overlap, so it never changes results.
- **Write the HUD only when it changes.** DOM writes cost real time on phones. Compare with the last written value first (see `updateUI()` in `hud.js`).
- **Use the shared terrain-height functions.** Pillow hills are intentional lawn features. New ground-following objects must use `terrainH()` / `driveSurfaceH()` as appropriate; streets and sidewalks remain level.

## Traffic navigation

The 24 persistent AI traffic vehicles use the full street grid, not closed loops: 12 compact cars and 12 pickup trucks. `streetLines` supplies the eight north-south/east-west road centerlines. `trafficBuildLeg()` plans one road segment to the next intersection and chooses a legal straight, left or right exit (weighted 56% / 22% / 22%, renormalized at city edges). Both types follow the same sampled lane-center path; turns use a short cubic curve within the intersection. Pickup traffic reuses the existing pickup mesh in four paint variants, with a 5-by-2-unit collision footprint and slightly lower cruising speeds. The intersection curve and road width accommodate that footprint; the smoke test checks all four oriented body corners at every sampled point rather than testing only the route centerline.

Starting road edges are shuffled with a fixed layout seed, so all 24 vehicles begin on distinct, varied street segments across the full grid while remaining reproducible. Each vehicle has its own deterministic decision seed. The AI stores its current grid node, heading, leg progress and visited-region mask for validation. Traffic remains persistent, and `aiKnockTime` still reduces the lane-recovery spring after collisions knock vehicles off their lanes. The player semi and trailer continue using the separate articulation and collision simulation; moving AI semis are deferred until route planning accounts for the combined tractor-trailer swept footprint at turns.

### Following behavior

A traffic car slows to the speed of the nearest traffic car ahead of it in the same lane, heading roughly the same way, and keeps a gap of about 2.5 units plus 0.7 seconds of that car's speed (`trafficFollowLimit()` in `vehicles.js`, constants `TRAFFIC_*`). `updateVehicle()` turns that limit into a smoothed `trafficCruise` speed: it brakes at up to 9 units per second squared and recovers at 3.5. The route progresses at the cruise speed, so a slowed car stays on its path. With a clear road ahead there is no limit, so free-flowing traffic is unchanged. Only other traffic counts as a leader, so the player can still catch up with and crash into traffic. It does not handle right of way at intersections, so crossing and oncoming contacts can still happen.

### Turns (T-028)

Traffic steered at most `TRAFFIC_YAW_RATE` (1.55 rad/s at the time; 2.6 since T-059, with turn speeds still worked out at 1.55 via `TRAFFIC_TURN_SPEED_RATE`). Turns toward the near lane have an average radius of about 4.3 units, which allows only about 6.7 m/s, while traffic cruises at 7 to 13.5 m/s, so cars used to swing wide into the oncoming lane after turning. `trafficTurnLimit(v)` in `vehicle_update.js` caps the cruise speed on a turning leg at 75% of (yaw rate x average curve radius) and brakes toward it gently (`TRAFFIC_TURN_BRAKE`) before the curve. Measured over four 10-minute `traffic_report.js` seeds: collisions about 30% fewer, opposite-direction contacts about half, lawn excursions about 60% fewer, and wrong-side samples just past intersections from about 780 to about 60 per 2 minutes. Remaining contacts are mostly left turns meeting oncoming cars inside intersections; there is still no right-of-way logic.

### Buildings (T-020)

Traffic normally never touches buildings, because buildings and rocks only stand outside the street corridors. A car knocked onto a lawn, though, steers back toward its lane in a wide arc. `trafficOffStreet(v)` in `vehicle_update.js` is true once the car has left the corridor far enough to touch something, and only then does the traffic branch run `resolveVehicleBuilding()` against `buildingColliders` (the same check the player gets). On-road traffic skips it, so normal traffic costs nothing extra. Measured headless: cars aimed at buildings from the lawn previously ended up to 8.7 units inside; now 0. A car that bounces off a wall can take a little longer to get back to its lane than one that passed through: over six 6-minute `traffic_report.js` seeds, three were identical and three had 1 to 6 more lawn excursions.

### Speed variation and routing while held back

Each traffic car's `maxSpeed` is its type's base speed (`trafficBaseSpeed`) plus a random offset of up to 5 mph either way (`TRAFFIC_SPEED_VARIATION_MPH` in `vehicles.js`), chosen once at startup with `Math.random`, so it differs on every page load. Routes stay seeded and repeatable, and the test tools seed `Math.random`, so their runs repeat. Pickups are still slower than compacts on average, but individual cars can overlap.

When a car is being held below its top speed by a slower car ahead, `trafficFollowLimit()` records that car in `v.trafficLeader`. `trafficChooseNextHeading()` then compares the leader's planned exit at the same intersection with the follower's options and halves the weight of that exit, halving again at each further intersection reached while still held back (`v.trafficFollowStreak`: 1/2, 1/4, 1/8). The weights stay 0.56 straight, 0.22 left, 0.22 right otherwise, and the streak resets as soon as the car is not held back at a decision.

## Activities

`src/activities.js` is the optional-activity framework. It is deliberately small.

- **Activity board, nothing auto-assigned.** Every entry in `activityDefs` has a start pad, but only three are live at a time (T-038): `activityBoard` holds one delivery, one smash and one stunt. `drawActivityBoard(excludeId)` takes the types in random order and picks each pad at random from those at least `ACTIVITY_BOARD_SPACING` (150) from the pads already picked, falling back to the farthest one. Measured over 1000 draws: always at least 140 apart, usually 150 or more, and every pad comes up. Finishing or skipping redraws the board without the activity just played. While no activity runs, the three live pads are drawn in the world (within `ACTIVITY_DRAW_DISTANCE` of the camera) and on the minimap, pinned to the map edge. Driving onto one starts it; walking onto it does nothing. Code that loops over live pads uses `activityBoardDefs()`; validation still checks every def.
- **Start on entry only.** `updateActivities()` keeps the set of pads the vehicle is on (`activityPadsInside`) and starts an activity only when the vehicle enters a pad. Finishing, spawning or skipping on top of a pad never starts it, and pads are also inactive for `ACTIVITY_RESTART_DELAY` seconds after a finish.
- **One at a time.** `currentActivity` is `{ def, phase, t, ... }` or `null`. While one runs, other pads are hidden and ignored. SKIP (or the `G` key) stops it with no penalty; the SKIP button is hidden when nothing is running.
- **Data plus type.** `activityDefs` holds hand-authored locations and payouts. `activityTypes[type]` holds behaviour: `start(def)` (pad position), `begin(act)`, `markers(act)`, `hud(act)`, `update(act)` (returns `"complete"` when the reward is due), `finish(act)` (celebration spot and text) and optional `cleanup(act)` on skip.
- **Types.**
  - `delivery`: pickup pad, then a drop-off. Payout is $75 plus 25 cents per world unit between them, capped at $150 (`deliveryPayout()`).
  - `smash`: on start, `addProp()` places the def's targets (barrels and crates) just past the pad, and the activity keeps references to those prop objects. Broken props are spliced out of `props` but keep `broken = true`, which is how progress is counted. A target broken by traffic still counts. Skipping removes unbroken targets. Prop smash cash ($18 each) is still paid as usual.
  - `stunt`: `updateVehicle()` records `v.lastRampId` at launch. The activity watches the controlled vehicle while it is airborne from the def's `rampId` and completes on landing if it stayed up at least `STUNT_MIN_AIR_SECONDS` (0.49 s). Measured headless: any launch gets about 0.47 s, and full throttle from the pad gives 0.5 to 0.7 s with every player vehicle at stock speed. A short jump says "go faster" and the activity keeps waiting.
- **Hooks into other files** (the only places other code touches it): `updateActivities(dt)` in `main.js`, `drawActivityMarkers(vp)` in `camera_render.js`, `activeMarkers()`, `ACTIVITY_MAP_COLORS` and `updateActivityHud()` in `hud.js`, the `G` key in `input.js`, `awardCash()` in `economy.js`, `addProp()`/`propSpotAllowed()` in `props.js` and `v.lastRampId` in `vehicle_update.js`. The HUD panel markup is in `index.html`.
- **Payout safety.** `completeActivity()` clears `currentActivity` before paying, so an activity can pay only once per run. There is no timer, no failure state and no cash deduction anywhere.

## Toybox Events

`src/events.js` holds the occasional Dr. BadDude events (T-015). It runs beside the activity board and never touches `currentActivity`.

- **Pool timer.** `updateEvents(dt)` (from `main.js`) draws one option from `EVENT_POOL` every `EVENT_ROLL_INTERVAL` seconds while no event runs (first draw after `EVENT_FIRST_ROLL`). The pool lists every event plus `null` for "no event". `drawFromEventPool()` (T-039) starts every option at weight 1, halves an option's weight each time it is drawn, and resets all weights once every option has been drawn. Options stay equal overall, but the longest run without one option drops from about 28 draws (plain random, per 4000 draws) to about 15. At most one event runs (`currentEvent`).
- **Test switch.** `?event=cityAttack|tuningRay|rewardRing|treasure|rival` in the page address starts that event on the first frame of play (`applyEventTestSwitch()`), optionally with `&tier=small|medium|large` or `&effect=soapTires|superSprings|turboOverload|boingBumpers`. Unknown values are ignored. It is for playtests; nothing in the game links to it.
- **Lifetime.** `startEvent(id)` places the event (`eventSpawners`) and slides out the comms panel (`#comms` in `index.html`) with the event name and Dr. BadDude's line for `EVENT_COMMS_SECONDS`. Each frame `eventUpdaters[id]` returns `"done"` on success. When `eventTypes[id].duration` runs out, `endEvent()` removes what was placed with no message, no cash change and no fail state.
- **Placement.** Built once at load from the world, deterministically: `eventLawnSites` (one open lawn spot per block, clear of buildings, rocks, ramps, props and activity pads) and `eventRoadSpots` (street centerlines away from intersections, ramps and pads). `pickEventSite()` prefers 60 to 200 units from the player, and for the ray and ring, ahead of the player.
- **Map and world.** `eventMarkers()` returns one pinned marker with a `shape` (burst, diamond, ring) that `hud.js` draws with `drawMapEventSymbol()`, so events never look like the round activity markers. `drawEvents(vp)` in `camera_render.js` draws gates, the ring, beacons and health pips.
- **City Under Attack.** A creature prop (`type: "monster"`) is pushed into `props`, so the normal prop collision, damage latching, debris and shadows all apply. Extra prop fields it uses: `model` (drawn instead of crate/barrel), `height` (airborne cars pass over only above it), `kickScale` (2.5, so gentle bumps shove it hard) and `smashCash: 0` (no ordinary $18; the event pays the tier payout). Tiers (T-045): small/medium/large, about 12/18/28 units tall, radius 3.7/5.6/8.6, health 22/36/55 (about 5/9/13 full-speed stock rams); payouts as set by T-044. Lawn sites need `EVENT_LAWN_CLEARANCE` (12) from buildings and more room from streets, leaving 46 sites.
- **Treasure (T-046).** A one-hit chest prop (`type: "treasure"`, `treasureChestMesh`, `hp` 0.5, `smashCash: 0`) on a lawn site. Breaking it pays `TREASURE_PAYOUT` ($500 since v0.22.1; $1,000 was too strong) through `awardCash()`, so the progression multiplier applies (up to $1,250 late in a session). Map symbol: square.
- **Rival (T-047).** Marks one on-road traffic car (`v.isRival`) in the usual distance band. While marked it cruises at most `RIVAL_MAX_CRUISE` (5.5 m/s, about 12 mph; the cap is applied in the traffic speed line of `vehicle_update.js`) so a stock car can catch it. `resolveVehiclePair()` calls `eventVehicleHit(a, b, impact)`; contacts between the rival and the controlled vehicle at `RIVAL_MIN_IMPACT` (2.2 m/s closing speed) or more count, with a 0.5 s cooldown. `RIVAL_HITS` (3) pays `RIVAL_PAYOUT` ($350). On timeout the car is simply unmarked. Map symbol: arrowhead.
- **Tuning pad assist (T-043).** `upgradePadAssist(v, dt, driving)` in `economy.js`, called from the player branch of `updateVehicle()` after the speed clamp. It does nothing while gas, reverse or boost is held, in the air, after the panel was closed, outside `inPadAssistArea()` (from the ramp crest to the far end, 6.3 to each side), or above `PAD_ASSIST_MAX_SPEED` (12 m/s). Otherwise it pulls toward `padCenter` (none within `PAD_ASSIST_REST_RADIUS`, so the car rests where it is on the pad), drifts slowly sideways toward the center line (cars barely slide sideways), and damps speed. Headless: driving in at full speed and letting go anywhere from z 20 to 34 stopped on the pad 8 of 8 times (3 of 8 without the assist); a 35 mph car 6 of 6. Note that the upgrade ramp launches cars at its crest like any ramp, so a heavily upgraded car arriving very fast still jumps past the pad.
- **Tuning panel close button.** `#upgradeClose` (and Escape) calls `dismissUpgradePanel()`; `upgradePanelDismissed` keeps the panel hidden and the assist off until the car leaves the pad area.
- **Props across the city (T-048).** `PROP_GROUPS` in `props.js` places a small group (2 to 5) of crates and barrels in every block outside the center, 196 props in total. Two costs were handled: drawing (`PROP_DRAW_DISTANCE`, 170 Manhattan units: ordinary props farther from the camera are not drawn; event props with `p.model` always are; draw calls 181 with 28 props, 195 with 196), and physics (`updateProps()` skips the building check for a prop that has not moved since its last check, and settles tiny drift to zero; physics 0.27 ms/frame with 28 props before, 0.48 ms with 196 after, headless).
- **Playable area.** `PLAY_LIMIT` (world_config.js, `WORLD_HALF - 4`) bounds vehicles, props (`updateProps`) and the walking player (`updateFoot`). Before T-025 the walking player was still clamped to the original +/-106 map, and props had no limit at all.
- **Tuning Ray.** A gate across a road. Crossing its line inside the road width (checked against the previous frame's side, so speed cannot skip it) gives the vehicle `v.rayEffect` for `RAY_EFFECT_SECONDS` (25 s), or the effect's own `seconds`. Effects are read where they are used in `vehicle_update.js` (`rayMul(v, "steer" | "grip")`, `rayAccel(v)`, `rayTopSpeed(v)`), so upgrades are never overwritten and nothing needs restoring. Effects (T-040):
  - Soap Tires: grip x0.12.
  - Super Springs: automatic hops from `updateRayEffects()` at `SPRING_HOP_SPEED` (8.6 m/s, about 2.5 units high since T-042), with `SPRING_GROUND_SECONDS` on the ground between hops so the player can steer. Hops set `v.rayHopActive`, which skips the airtime bonus on landing (a real ramp launch clears it), clear `v.lastRampId` so they never count as a stunt jump, and suppress "Nice landing!".
  - Turbo Overload: 100 mph top speed and `TURBO_ACCEL` (30 m/s^2, 0 to 100 mph in about 1.8 s) for `TURBO_SECONDS` (18 s since T-042). Afterwards `v.turboFade` eases the top speed back to normal over `TURBO_FADE_SECONDS`. At the 0.04 s frame cap 100 mph is about 1.8 units a frame, shorter than a car; 120 headless 100 mph wall hits never put the car inside a building.
  - Boing Bumpers: `rayBounce(v, awayX, awayZ, impact)` is called from `resolveVehicleBuilding()` and `resolveVehiclePair()`. Above `BOING_MIN_IMPACT` it adds a hard rebound (`BOING_BOUNCE` 13 m/s plus `BOING_IMPACT_SHARE` of the impact) and a hop. The car's normal reverse limit (36% of top speed, about 7 mph) used to cut the rebound off on the next frame. Since T-042 a bounce opens a `BOING_SLIDE_SECONDS` (1.8 s) window in which `rayReverseCap()` / `rayForwardCap()` (used by the speed clamp in `vehicle_update.js`) and grip ease back linearly from `BOING_SPEED_CAP` and `BOING_SLIDE_GRIP`, so the rebound carries and slows smoothly. A 15 mph wall hit now throws the car back about 19 units at up to 36 mph (v0.20: about 2.6 units). Props are not bounced off, so smashing still works.
- **Reward Ring.** A golden ring standing on a road. Crossing it inside the ring gives one random permanent upgrade through `applyUpgrade(v, tier)` in `economy.js` (the same function the tuning pad uses).
- **Presentation (T-032).** The comms panel shows Dr. BadDude's portrait (`assets/images/dr_baddude.jpg`). `startEvent()` plays the klaxon and comms sounds and calls `setEventAlert(true)`, which adds `event-alert` to `<body>`; the CSS fades in `#eventTint` (dark red vignette, a short flash at the start) until `endEvent()` turns it off. A creature arriving calls `startScreenShake(EVENT_SHAKE[tier], EVENT_SHAKE_SECONDS)` (`camera_render.js`); the shake only offsets the drawn view, never the camera's own position, and is reduced under prefers-reduced-motion.

## Sound (T-034)

`src/audio.js` loads right after `core.js` so every file can call it. The Web Audio context starts on the first tap or key press (browsers require one). Every file in `SOUND_FILES` is fetched and decoded once; a missing or undecodable file is silently skipped. Without Web Audio (headless tests) all calls do nothing, but `sfx()` still records names in `soundLog` for the smoke test.

- **One-shots.** `sfx(name, volume, rate)`, `sfxVaried()` (small random pitch) and `playCrashSound(impact)`. A sound cannot replay within `SOUND_MIN_GAP` (0.06 s) and at most `SOUND_MAX_VOICES` (10) play at once, tracked by end time rather than `onended`.
- **Loops.** `updateAudio(dt)` (from `main.js`) sets the engine loop's pitch from speed and throttle (`v.audioThrottle`, set in `vehicle_update.js`) with a per-vehicle base in `ENGINE_PITCH`, and the skid loop's volume from sideways speed on the ground. Both fall silent on foot.
- **Level.** Three levels (on 0.55, quiet 0.2, off) on the master gain, cycled by `#soundToggle` or M and kept in localStorage. The button sits just under the dashboard; `placeSoundButton()` re-measures every 0.5 s because the dashboard height changes with the HUD layout. The context is suspended while the tab is hidden.
- **Hooks.** Crash (every new hit, even when the cooldown blocks the cash), coins for cash, prop smash, creature hit and smash, landing thump, boost, car door, upgrade purchase, activity start, pickup and finish, skip click, event klaxon, comms, ray zap, Turbo, Super Springs hop, Boing bounce, Reward Ring and event wins.
- **Assets.** MP3 (mono, 56 kbps) for one-shots because every browser decodes it; the two loops are short WAVs so they loop without the MP3 gap. About 290 KB in all. `tools/make_sounds.js` rebuilds the klaxon, boing and both loops; sources are in `ASSET_CREDITS.txt`.

## Reward feedback (T-027)

- **Message line.** `say(text, ms)` (interaction.js) is for ordinary notes. `sayBig(text, ms)` (feedback.js) is for big moments: activity finished, event won, Reward Ring, Tuning Ray effect, upgrade bought. While one shows, `say()` drops ordinary notes so they cannot cover it. `showMessage()` always shows; it is used for replies to a button press (tuning pad refusals).
- **Cash chip.** Small rewards (crash bonus, smashed prop, air time) no longer use the message line: `rewardPop(amount, label)` pops `#cashPop` under the cash counter ("+$24 CRASH"). Rewards within `CASH_POP_MERGE` (1.1 s) add up in one chip, labelled COMBO when the sources differ. `awardCash(amount, label)` pops the chip too and returns what was really paid.
- **Counter.** `updateFeedback()` (called from `updateUI()`) owns the `#cash` text; `fitCashText()` shrinks its font (to 8 px, then shortens to $12.3k) instead of cutting it off, and on phones the total has its own row in the panel: income rolls up (a share of the gap per frame), spending shows at once, and `cashBump()` bounces the counter. hud.js no longer writes it.
- **Real amounts.** Activity and event messages show the amount actually paid, which grows with the reward multiplier after upgrades (they used to show the base payout).

## Start screen (T-052)

Before START, `main.js` still draws the world each frame (no physics), and `updateCamera()` hands over to `showroomCamera()`, which circles the chosen vehicle (the semi is framed on the whole rig) and glides between vehicles when the choice changes. The card sits at the bottom of the screen, and `showroomCamera()` aims so the vehicle sits in the middle of the space above the card (it reads the card's top each frame). On landscape phones (height 520 or less) the card becomes a single strip; on portrait phones it drops the description and controls line. `START_VEHICLES` lists the three starting vehicles (compact, pickup, semi) with a hand-written "good at" and "tricky" line each; Speed (acceleration), Turning (`steerRate`) and Strength (mass plus trailer) are 1 to 3 stars worked out from the real handling numbers, so they stay true after T-031 retunes. Browse with the arrow buttons, Left/Right or A/D, or a horizontal swipe of 40 px or more anywhere on the start screen; Enter starts. The choice is kept in localStorage (`toyCityVehicle`). The START button calls `applyStartVehicle()` (from `core.js`): the chosen vehicle becomes `controlled` and the others are parked where they stand.

## Backyard scenery (T-026)

The toy city is a play mat lying on a real backyard lawn. Scale: 1 unit is about 2.5 cm (a toy car is about 10 cm). `src/backyard.js` builds one mesh (about 43,000 vertices, one draw call): the real lawn 0.8 below the mat top with mowing stripes, the neighbour's grass to the horizon, grass tufts (5 to 16 units) just off each edge of the mat, about 26 clumps of short closed tulips (red, pink, yellow, orange, purple), a 72-unit wooden fence (`BACKYARD_FENCE`, about 1,500 to 1,900 units out), the house (`BACKYARD_HOUSE`) inside the yard with its back to the north fence (windows at least 90 units from its corners, a red front door with a porch), two trees, round shrubs along the fence and a sandbox with a pail and spade. Mostly flat cards lit from the mat's side.

`drawBackyard(view, aspect)` runs at the start of `drawWorld()`: its own projection (far `BACKYARD_FAR` 7000; the city's is 1400), a lighter haze (`uFogRange`, `BACKYARD_FOG`; the city uses 480 to 1050), then `gl.clear(DEPTH_BUFFER_BIT)` so the city always draws on top. That is safe because all scenery lies outside the square mat and the camera stays over the mat. Nothing here collides or can be reached (`PLAY_LIMIT`).

## Vehicle handling (T-031)

The three starting vehicles are tuned to feel different, measured with `node tools/handling_report.js` (headless; buildings and other traffic moved aside):

| Measure | Compact | Pickup | Semi |
|---|---|---|---|
| 0 to 15 mph (s) | 1.2 | 1.7 | 2.7 |
| Top speed (mph) | 20 | 23 | 22 |
| Stop from 20 mph (units) | 2.9 | 3.7 | 6.1 |
| Turn radius at full lock (units) | 1.9 | 2.6 | 5.4 |
| Crate thrown at (mph) | 27.3 | 37.6 | 50.4 |
| Own speed lost on a crate (mph) | 2.4 | 1.7 | 1 |
| Parked car knocked to (mph) | 13.8 | 19.8 | 23.7 |
| Own speed lost on a car (mph) | 13.2 | 11.3 | 4.2 |

- **Compact:** quickest to pick up speed (`accel` 6.4) and the tightest turns (`steerRate` 2.3); light, so it loses the most speed in crashes and takes about three full-speed hits to break a crate.
- **Pickup:** the highest top speed (23 mph) and a little more slide in hard turns (`lateralGrip` 3.2); `smashWeight` 1.35, so crates fly further and break in two hits.
- **Semi:** slow to start and turn (`accel` 3.4, `steerRate` 0.9), 22 mph top; `smashWeight` 2.0, so it breaks a crate in one full-speed hit and barely slows down.
- `smashWeight` (vehicles.js, default 1) multiplies prop damage (`damageProp`) and the kick given to props, and divides the speed the vehicle loses on a prop (`resolveVehicleProp`). Vehicle-to-vehicle crashes already used mass. The start screen stars read these numbers: Speed from `baseAccel` and `baseMaxSpeed`, Turning from `steerRate`, Strength from `smashWeight`.

## Get unstuck (T-054)

`updateUnstuck(dt)` (from `main.js`) keeps the spot where the driven vehicle last was; moving more than `UNSTUCK_MOVE` (1.5 units) resets it. After `UNSTUCK_AFTER` (4 s) without real movement, of which at least `UNSTUCK_TRYING` (1.5 s) with gas, reverse or steering held (`v.tryingToDrive`, set in vehicle_update.js), `#unstuckBtn` shows. A parked car with no input never brings it up. `getUnstuck()` (button or R while it shows) finds the nearest street centre line, faces along it the way the car was roughly pointing, puts it in the right-hand lane, slides along the street until no vehicle is within 7 units, and stops it level; the semi's trailer is placed behind it.

## Data-driven map, phase 1 (T-055)

- **Map grid** (`src/map_grid.js`, loaded after `world_config.js`). One record of what occupies the map. Streets and sidewalks (as full-length bands), ramps, buildings, rocks, trees and the starting props call `mapClaim(kind, cx, cz, hx, hz, ref)` as they are built. Placement asks `mapBlocked(x, z, hx, hz, { street: 1, building: 2, ramp: 0.8 })` (blocked if within that margin of that kind; kinds not named are ignored) or `mapNear(x, z, kinds, dist)` (true distance to the nearest rectangle). A 20-unit spatial hash keeps lookups local. The tests copy the old per-system checks exactly, so the city did not change. Props claim where they start; the grid is for placing things at load, not for live physics.
- **Ramps are assets.** `makeRamp(id, x, startZ, { halfWidth, rise, up, flat, down, style, color })` in `world_config.js` returns a ramp record; `buildRampMesh(b, ramp)` in `world_city.js` draws any ramp from its `RAMP_STYLES` entry (`stunt` or `tuning`: materials, deck colour, cheeks, edge trim). Ramp physics, shadows and activities already read the ramp records, so they follow automatically. The tuning pad is laid out from its ramp by `tuningPadLayout(ramp)` (deck, stripes, centre, the accept box used by `atUpgradePad`, the panel and assist box used by `nearUpgradePad`/`inPadAssistArea`). To move the tuning ramp, change the `makeRamp("upgrade", 32, 14, ...)` line; the pad, arrow, panel trigger and smoke tests all follow.
- **Prop types** (`PROP_TYPES` in `props.js`): model, debris mesh, mass, radius, hp, smash cash and shadow height per type. `addProp` throws on an unknown type. Rendering, shadows, debris, smash cash and the activity validation all read the registry. A new prop is a model in `vehicles.js` plus one registry entry.
- **Scenery types** (`SCENERY_TYPES` in `world_city.js`): trees and rocks, each with a count, seed, `sample(rand)`, `blocked(spot)` and `build(b, spot, i)`. `scatterScenery` runs them in order, each with its own seeded stream, so spots are reproducible.
- **Same map check:** `node tools/map_snapshot.js > /tmp/before.json` before a change, then `node tools/map_snapshot.js --compare /tmp/before.json` after. It hashes every built mesh and lists buildings, shadow casters, props, ramps, the pad, activities, lawn sites, road spots and the height field, and prints "Map identical" or which parts differ. Use it for any refactor that should not move anything.
- Random map layouts were dropped by the owner (2026-11-28); the map stays hand-made. The registries are for adding things easily.
- **Street lamps** (T-056, `world_city.js`): one per side of every block of every street, staggered, a quarter block in from each junction. The pole stands on the outer part of the sidewalk and the arm (`LAMP_REACH`) reaches toward the road so the head hangs over the curb. Placed through the grid (skipped inside ramps or buildings), claimed as `lamp`, listed in `streetLamps`. Not solid on purpose.

## Versioned file loading (T-064)

The loader in `index.html` reads `GAME_VERSION` from the page title (`Toy City · v1.0.3`) and requests every script and the vehicle model files with `?v=GAME_VERSION`. **Bumping the version in the title is what makes browsers fetch new files after an update**, so bump it with every release (the smoke test checks the title holds a version and that no fixed `?v=` tag is used). The old fixed `?v=0.22.1` let Safari run a cached `input.js` against a newer `index.html` (owner's iPhone after v1.0.2: "null is not an object evaluating startbtn.disabled"). `showFatalError` now keeps the first error on screen and sets `TOY_CITY_FATAL` so the loader stops.

## HUD layout (T-063)

`setHudProfile()` in `input.js` picks the layout on load and on every resize: `hud-mobile` for a coarse pointer or a viewport up to 760 px wide, otherwise `hud-desktop`. There is no manual override any more (the old AUTO/DESKTOP/MOBILE button and its `toyCityHudMode` localStorage key were removed; the key is deleted on load so no device stays stuck).

## iPhone Safari zoom and lost graphics (T-062)

iOS Safari ignores `user-scalable=no`, so a double tap or pinch on the HUD zoomed the page (owner screenshot from an iPhone, 2026-11-29: dashboard running off the right edge, touch controls off screen, car apparently frozen). `html, body` now have `touch-action:manipulation` (no double-tap zoom), `user-select:none` and `-webkit-touch-callout:none`; `input.js` cancels Safari's `gesturestart`/`gesturechange` (pinch) unless the page is already zoomed (`visualViewport.scale > 1.01`), so a stuck zoom can still be pinched back. `core.js` handles `webglcontextlost` with a restart card and a Reload button (`showFatalError(title, detail, advice, offerReload)`). Note that `touch-action` is intersected with ancestors, which is why the body uses `manipulation` and not `none` (the start screen needs `pan-y`).

## Smashable lamps and big trees (T-061)

- **Street lamps** have their own mesh (`lampMesh`, built by `buildLampMesh()` in `world_city.js` from `streetLamps`). `updateLampSmashes()` (collisions.js, called from `updatePhysics`) checks the player's vehicle and trailer footprints against nearby lamps through the map grid; above `LAMP_SMASH_MIN_SPEED` (1.5 m/s) a touched lamp breaks: `broken` set, its shadow caster `hidden`, debris (`debrisModels.lamp`, `lampHead`), `LAMP_SMASH_CASH` ($5, flat like prop smashes), then the lamp mesh is rebuilt (`disposeMesh` frees the old buffer and VAOs) and `rebuildStaticShadows()` (shadows.js) rebuilds the static shadow buffer without hidden casters. Lamps never push the car; traffic does not break them. Broken lamps stay broken for the session.
- **Trees** are scaled by `treeScale(i)`: 3x to 4x, spread by the tree's index so the random stream is unchanged. Each tree has a solid trunk collider (`kind: "tree"` in `buildingColliders`), a static shadow, and a map grid claim the size of its canopy. The whole canopy is kept off streets and sidewalks, buildings, ramps and rocks. Trees have their own mesh (`treeMesh`, from `sceneryTrees`) so that `clearTreesNear(points, clearance)` can remove trees after load: the end of `activities.js` clears any tree within 4 units of an activity spot (pickups, drop-offs, smash targets, starts). Event lawn sites also keep clear of trees. With the bigger canopies about 170 trees fit (was about 330 small ones).
- `mapUnclaim(item)` (map_grid.js) removes a claim.

## Renderer speedups (T-060)

- **Vertex array objects.** `draw()` in `renderer.js` uses `OES_vertex_array_object` when the browser has it (practically all WebGL1 browsers; otherwise it falls back to the old per-draw setup). Each mesh gets one VAO per shader program (`mesh.vaos`, keyed by `activeProgram`, made on first draw), holding its buffer, attribute pointers and index buffer. A draw is then a VAO bind (skipped when the same VAO is still bound), the model matrix and the draw call. Measured in the headless WebGL harness: about 2,700 GL calls a frame before, about 620 after (including the VAO binds), with a pixel-identical picture in both lighting modes and after switching modes mid-game.
- **Rule:** any code that enables vertex attributes, sets attribute pointers or binds an `ELEMENT_ARRAY_BUFFER` outside `draw()` must call `releaseMeshVao()` first, or it changes the bound mesh's VAO. `shadows.js` and the vehicle loader in `vehicles.js` do; the smoke test checks they still call it. `ARRAY_BUFFER` binds alone are safe.
- The disabled edge attribute's constant (0,0,0,0, "no bevel") is global state, not VAO state; `draw()` sets it once per attribute slot (`edgeZeroSlot`).
- **Shadows:** attribute and uniform locations are looked up once; the moving-shadow vertices reuse one growing typed array and GPU buffer (`bufferSubData`) instead of a new array and GPU allocation every frame.
- **Frame cap** (`main.js`): a running average of the display's frame interval; under 10 ms (120 Hz screens) `frame()` skips every other display frame, so the game runs at about 60 fps. 60 and 90 Hz screens are untouched. Zero or backwards timestamps are ignored.

## Tuning pads (T-059)

There are five tuning ramps: `tuningRamps` in `world_config.js` (the original `upgrade` near the start, plus `upgrade-ne`, `upgrade-nw`, `upgrade-se`, `upgrade-sw` a block in from each corner). `tuningPads` holds each ramp with its `tuningPadLayout`, plus `center` (set in `economy.js`). `upgradeRamp`, `upgradePad` and `padCenter` still name the first one. `padAt(x, z)`, `padNear(v)` and `padAssistFor(v)` find which pad a car is on, near or coasting into, so `atUpgradePad`, `nearUpgradePad`, the stop assist, the floating arrows (one per pad, hidden over the one you are parked on), pad shadows and the meshes all work for every pad. The minimap draws each pad in view as a gold square with a green up arrow. To add or move a pad, edit one line in `tuningRamps`; the smoke test checks every pad (pad area, deck height, stop assist), buying at a far pad, and that no spot on the map is more than 330 units from a pad.

Traffic steering: `TRAFFIC_YAW_RATE` (the AI steering cap) is 2.6 rad/s since T-059 (was 1.55), which halves lawn excursions. Turn speeds are still worked out with `TRAFFIC_TURN_SPEED_RATE` = 1.55: tying them to the higher cap let cars take corners faster and swing into the oncoming lane.

## Semi camera and trailer hops (T-058)

Vehicles carry `cameraBack` and `cameraLift` multipliers for the chase camera (default 1; the semi uses 1.1 and 1.9). For a vehicle with a trailer, `updateCamera` adds the distance from the cab to the trailer's back end to the follow distance and aims at the middle of the rig. `updateSemiTrailer` lifts the trailer by however far the cab is above its own ground, so Super Springs hops and ramp jumps move the whole rig. Street lamp feet sink 0.06 into the sidewalk and the arm stops 0.2 short of the head's end: faces are not culled, so coplanar faces flicker.

## Pillow hills (T-057)

`pillowHills` in `world_config.js` is a list of `makeHill(id, x, z, { r, h })`. `terrainH(x, z)` returns the sum of the hill profiles, `h * (1 - d^2/r^2)^2` (round top, smooth rim), so everything that already asks `terrainH` or `driveSurfaceH` follows: vehicles (height, pitch and roll), props, trees, rocks, shadows, event props. Streets and sidewalks are boxes and stay flat, so hills belong inside a block's lawn. `buildHillMesh` (world_streets.js) draws each hill as a 1-unit grid of knit mat with smooth normals and the same edge frame as the flat mat's top face, so it shades identically; flat cells are skipped. Each hill claims `hill` on the map grid. Cars stay glued to the slope (no launch over the crest). `updateCamera` keeps the camera at least 1 unit above the hill surface. The smoke test checks hills against buildings, ramps, streets, props, lamps, activity spots and each other, and drives over the steepest one.

Fog is per pixel (T-057): the fragment shaders compute `smoothstep(uFogRange, distance(uCamera, vWorld))`. It used to be per vertex, and the lawn is one 880-unit box, so the lawn took the fog of its far corners everywhere (the old mint tint) and a finely built hill showed as a lighter patch.

## Tuning ramp and its arrow

The tuning ramp (`upgradeRamp`, `upgradePad` in `world_config.js`) moved 6 units toward -z in v0.28.1, because its far end ran into the sidewalk of the street at z = 55. Since T-055 the pad numbers in `economy.js` (`atUpgradePad`, `padCenter`, `nearUpgradePad`, `inPadAssistArea`) come from `upgradePad = tuningPadLayout(upgradeRamp)`. The smoke test checks every ramp against every street and sidewalk. `drawUpgradeArrow(vp)` (economy.js, called after the activity markers) draws a green up arrow with a white outline, bobbing and turning above the pad, hidden while you are stopped on the pad. `shadowSurfaceH()` keeps the ramp shadow lift for `SHADOW_MAX_EDGE` past each ramp end.

## Toy plastic look (T-029)

Both shaders (advanced PBR and simple Blinn-Phong) share one look, so the lighting toggle changes highlight quality, not color. Tunables are the `TOY_*` constants at the top of the shader source and `TOY_LIGHT` in `renderer.js`.

- **Materials.** `MeshBuilder.useMaterial(roughness, metallic)` keeps the roughness it is given (0.15 to 0.95): toys about 0.15 to 0.35 (glossy), ground, roads and concrete about 0.8 to 0.97 (satin play mat). Metallic is scaled to at most 0.17, painted toy metal rather than chrome. Before v0.24.0 every roughness was squeezed into 0.17 to 0.36, so the lawn and roads were as shiny as the toys and threw a large sky-colored glare across the screen.
- **Light.** `TOY_LIGHT`: a warm sun about three times the sky fill (`TOY_AMBIENT` 0.7), so the faces of a block read clearly different. Ambient light multiplies the base color, so shaded faces stay colored. The sun direction is shared with `shadows.js` (`shadowSun`).
- **Reflections.** Glossy surfaces reflect a procedural sky, horizon and ground gradient through a Fresnel term, capped at `TOY_REFLECT_MAX` (0.45) and faded out for rough surfaces. Faces turned toward the camera keep their pure color; edges and side-on faces pick up a soft sheen. The old shader added a constant sky tint to every pixel, which lifted the dark channels of saturated colors (a red's green and blue) and turned everything pastel.
- **Tone mapping.** A filmic (ACES-style) curve applied to brightness only, after `TOY_EXPOSURE` 0.8, so mid-tones stay punchy and hues do not drift. The old per-channel curve compressed the strongest channel most, pulling every color toward grey. Shaded faces get a small saturation boost (`TOY_SHADE_SATURATION`) so yellow in shade stays yellow instead of olive; anything above 1.0 blends toward white like a real overexposed highlight.
- **Colors.** Lawn is play-mat green `[0.3, 0.6, 0.26]` (was sage). Vehicle paint from the CC0 models is pushed toward toy-bright with `VEHICLE_PAINT_SATURATION` (1.8) in `createIndexedVehicleMesh()`; greys, whites, glass and tires are left alone.
- **Rounded edges (v0.25.0).** Builder vertices are now `MESH_STRIDE` (16) floats: position, normal, color, material (roughness, metallic, tangent axis plus 4 for fabric) and edge (u, v, half width, half height). `box()` writes each face's edge data, and `cylinderY()` sides write theirs for the top and bottom rims. `toyEdgeNormal()` (shared GLSL, both shaders) bends the normal up to 45 degrees in a band `TOY_BEVEL` (0.22) wide along each edge, at least about a pixel wide (`uPixelAngle`, set each frame) and faded out by `TOY_BEVEL_FAR`. It also returns contact shading: side faces darken toward their base or y = 0 (`TOY_CONTACT`). Triangles, quads, cones and the CC0 vehicle meshes (12-float stride; `draw()` feeds them a constant zero edge) get no bevel, so roads and ramps stay flat.
- **Plastic highlights (v0.25.0).** Advanced: a sharp clearcoat lobe (`TOY_CLEARCOAT`) on glossy surfaces and slight wrap lighting tinted by the toy's own color past the shadow line (`TOY_WRAP`). Simple: a high-power Blinn glint.
- **Knitted play mat (v0.25.0).** The lawn (`useMaterial(..., 1)`) is knitted fabric. `assets/images/knit_normal.png` (256 x 256, 4 x 4 stockinette stitches, baked by `tools/make_knit_texture.js`) is a bump map: R and G are the normal, B is groove shading with a small random shade per stitch. It is uploaded with mipmaps and REPEAT (`uploadFabricMap()`, texture unit 0; a flat 1 x 1 stand-in until it loads). Stitch size is `FABRIC_STITCH` (0.7 by 0.504 world units). Coordinates are measured from `uFabricOrigin`, the camera snapped to whole tiles, so low-precision phone shaders still draw clean stitches far from the world origin. `toyFabric()` fades the bumps out by stitch size on screen. Grooves stay dark and wool gets a soft sheen at glancing angles instead of a highlight.
- **Checking it.** No real browser is available to agents, but real WebGL renders work headless: the `gl` npm package (headless-gl) under `xvfb-run`, with the page in jsdom and typed arrays copied across realms. This produced the before and after screenshots for v0.24.0. It is not part of the repo.

## Mix and music (T-051)

- **Mix (v0.23.1).** The volume in `SOUND_FILES` now evens out each file's own loudness, measured as RMS while it plays: big moments about -20 dB, ordinary effects about -23 dB, small ones about -26 dB. `ENGINE_VOLUME` dropped from 0.22 to 0.1 (about -36 dB at cruise), so the engine sits under everything. Sound levels are 0.32 (on) and 0.11 (quiet), 10 dB under the v0.23.1 levels since v0.23.2. A gentle `DynamicsCompressor` after the master gain stops stacked sounds from clipping.
- **Music.** `src/music.js` streams `assets/music/*.mp3` through two `<audio>` elements routed into the master gain with `createMediaElementSource`, so the sound level covers music. Decoding whole songs would cost about 20 MB each on a phone. `MUSIC_TRACKS` (five upbeat major-key tracks, mastered to about -18 LUFS, then `MUSIC_VOLUME` 0.35) play in order from a random start, crossfading over `MUSIC_FADE_SECONDS` a little before each ends. `setEventAlert()` in `events.js` calls `setEventMusic()`, which crossfades to `EVENT_MUSIC` (looped) for the event and back to the playlist after. Music starts with the audio context on the first tap or key press. `#musicToggle` (under the sound button) and N turn music on or off, remembered in localStorage. Media elements keep playing while the context is suspended, so `pauseMusicForHiddenTab()` pauses them with the tab. If media routing fails the element's own volume is used.

## Crash bonus cooldown (T-050)

`registerCrashReward()` still pays once per new contact (up to $45, unscaled), but each surface pays at most once per `CRASH_REWARD_COOLDOWN` (8 s) of game time. A surface is one building (`crashSurfaceKey()` merges the cab and trailer keys) or one pair of vehicles. Headless (`node tools/economy_report.js 2 1`): ramming one wall earned $738 a minute before and $189 after; head-on traffic $443 before and $225 after; focused activities are now the best rate at about $234.

## Recipes

- **New building:** call `addBuilding(...)` in `world_city.js`. Keep it inside a street block, off the road grid.
- **New prop:** today there are two types, `crate` and `barrel`. Their meshes are built in `vehicles.js` (`crateModel`, `barrelModel`), their stats are in `addProp()` in `props.js`, and they are drawn in `camera_render.js`. A new type touches all three. Place props with `addProp(type, x, z)`.
- **New street piece:** add an entry to `streetModules` in `world_streets.js` and place it through `placeStreetUnit`.
- **New vehicle:** add its mesh to `assets/`, create it with `createVehicleVisual`, and spawn it with `vehicle(...)` in `vehicles.js`.
- **New delivery:** add a `delivery(id, pickup, dropoff)` line to `activityDefs` in `activities.js`; the payout comes from the distance. Run `node tools/smoke_test.js`, which rejects pads that overlap buildings, rocks, ramps or each other, and drop-offs that sit on another activity's pad.
- **New smash site or stunt jump:** add a def with `type: "smash"` (a `start` pad and `targets`) or `type: "stunt"` (a `start` pad on a ramp run-up and its `rampId`). The smoke test checks target spots and that a stunt pad lines up with its ramp.
- **New activity type:** add an entry to `activityTypes` with the functions listed under "Activities", then add defs that use it.

- **New Toybox Event:** add an entry to `eventTypes`, a spawner in `eventSpawners`, an updater in `eventUpdaters`, drawing in `drawEvents()`, and its id to `EVENT_POOL` (equal weight is the rule). `validateEventData()` fails if an event is missing from the pool.

## Testing

- `node tools/smoke_test.js` (after `npm install jsdom`). Boots the game headless, drives for 400 frames, checks the 24-vehicle mixed grid fleet (12 compact cars and 12 pickups), unique seeded starts across the four quadrants, legal intersection decisions, full-body pickup clearance through sampled turns, two minutes of turning/cross-district travel, and collision recovery, checks the activity board (three live pads, one per type, spread apart, every pad gets a turn, redraw on finish and skip without the activity just played, off-board pads do nothing, nothing starts on its own, pads start only on entry, on foot does nothing, one activity at a time), plays a delivery, a smash run (including skip cleanup and a traffic-broken target) and a real full-throttle stunt jump (plus a slow roll and a wrong ramp that must not count), checks single payouts, checks activity locations against buildings, ramps and each other, checks that knocked traffic stays out of buildings, checks the Toybox Events (pool with "no event", halving weights with reset, no long gaps, the test switch for all five events, the four ray effects including a real 100 mph Turbo run, 100 mph wall hits, the Turbo fade, Boing Bumpers rebounds and the doubled hop height, timer draws, one at a time, comms, map symbol, quiet timeouts, activities unaffected, creature shove and single payout, all three tiers, ray gate opt-in by crossing, effects that undo without losing upgrades, Turbo cap, Super Springs hops, ring upgrade exactly once), checks that ramp side walls match their decks and that shadows stay above ramp surfaces, and fails on exceptions or NaN. It cannot judge visuals, so a human still needs to look at changes.
- `node tools/traffic_report.js [minutes]` simulates the AI traffic with no player and reports collision incidents (grouped, not per frame), their kinds, and how often and how long cars leave the road. Run it before and after changing traffic code. It is a measurement, not a pass/fail test.
- Visual and feel changes need a real browser check. Say so in `agent_comments.md` when you could not do one.

`tools/soak_test.js [minutes] [seed]` (T-025) runs long randomized play: a "monkey" driver alternates random inputs with heading for the current objective, and also boosts, handbrakes, switches vehicles, skips and starts events. It reports errors, non-finite state, money per minute by source, hard-stuck episodes (forward and reverse both fail), objective props outside the playable area, the longest activity and event, camera time inside buildings and camera lag, and wedged traffic. It exits non-zero on a hard problem. About 45 s per 10 simulated minutes.

`tools/economy_report.js [minutesPerStyle] [seed]` (T-049) prints upgrade prices by level, the reward multiplier stages, base payouts, earnings per minute for several play styles measured in the real game (wall ramming, head-on traffic, props, ramp jumps, focused activities on the real board, the event pool's expected value, and mixed play from `soak_test.js`), and minutes to afford 3, 6 and 12 upgrades for each. It reports only; balance lives in T-044. About 2 minutes at the default 4 minutes per style.

### Camera (T-033)

`updateCamera()` keeps its smoothing, with two additions. `CAMERA_MAX_LAG` (4.5) caps how far the camera may trail its intended spot: normal driving lags about 2.5, so only very fast travel is affected (at Turbo Overload's 100 mph the camera sat 23 units from the car; now 15, against 13 normally). `keepCameraOutOfBuildings(target)` casts from the look-at point to the camera against building footprints below their roofs and moves the camera just in front of the nearest wall. Soak runs went from about 1 to 1.6% of frames with the camera inside a building to none.

## Known technical debt

- Large functions: `updateVehicle()` in `vehicle_update.js` is about 170 lines.
- Shared global state makes the dependency graph implicit. Converting to ES modules is possible later but needs explicit exports for all shared state. Not worth doing until it hurts.
