# TASKS

Keep this file concise. Each coding agent works on one task at a time. Move finished items to Done with a date.

## How to write a task

```
### T-000 Short title
Assigned to: Claude | ChatGPT | project owner
Files: files this task may touch (new files marked "new")
Why: one sentence.
Done when: observable result a person can check.
Notes: constraints, links to DESIGN.md decisions.
```

## Outstanding tasks

### T-003 Confirm the child's primary input device
Assigned to: project owner.
Status: no longer blocks interface design; T-012 supports keyboard and touch with automatic desktop/mobile detection and a manual override. Confirm the most-used device after further playtesting if it becomes useful.
Why: Knowing the primary device can guide later usability tuning, but both input modes are supported.
Done when: record the most-used device in `DESIGN.md` if/when confirmed.

### T-015 Toybox Events: Dr. BadDude's Bad Ideas (future milestone)
Assigned to: project owner / design; engineering assignment after normal activity types are implemented and event designs are finalized.
Status: design concept approved for future planning; discussion only. Do not begin implementation yet.
Files: to be determined when the milestone is authorized.
Why: Add occasional, optional, surprising city-wide events that make the world feel like a toybox, using familiar driving controls and existing gameplay systems wherever possible.
Done when:
- Establish a lightweight event framework for occasional, self-contained, optional events that do not forcibly interrupt free roam or cancel an activity already in progress.
- All events share a recognizable connection to Dr. BadDude, an overconfident inventor whose experiments and excuses create the situations the player gets to resolve.
- Keep event instructions and announcements short and child-readable; each event should be immediately understandable and have a satisfying visual/reward payoff.
- Finalize event timing, activation/acceptance, map markers, duration, rewards, cleanup and compatibility with normal activities before implementation.
- Implement the approved event set below only after the normal activity types are complete and the owner authorizes the milestone.

**Approved event concepts and current one-liners**

1. **City Under Attack:** A blocky giant toy creature spawns in the city. Smash it before the event timer expires. Support a few difficulty tiers with different creature models/health/rewards. The creature is stationary and unanimated; it uses prop-like health and the existing destruction/particle system. Give it exaggeratedly light physical response so even low-speed bumps visibly move it. No enemy AI or combat system.
   - Dr. BadDude: “Technically, the containment system worked. The City is the containment system!”
2. **Tuning Ray:** Dr. BadDude's ray temporarily changes the player's vehicle handling rather than its physical size. Candidate effects include Soap Tires (very slippery), Super Springs (exaggerated bouncing), Turbo Overload (extreme acceleration / temporary speed boost) and Tank Treads (heavy steering with strong traction). Final effect list and duration remain to be tuned.
   - Dr. BadDude: “Your car is 37% better. I just need to measure what!”
3. **Reward Ring:** A golden ring appears at a random eligible location. Drive through it to receive a random stat upgrade; decide later whether upgrades are temporary or permanent and balance accordingly.
   - Dr. BadDude: “It's perfectly safe. The test dummy only exploded once!”
4. **Rival:** A marked rival vehicle appears. Wreck into it before the time limit expires. Reuse existing vehicle collision behavior where possible.
   - Dr. BadDude: “I've maxed out my crash insurance! Let's see what it pays out!”
5. **Treasure:** A special smashable object appears somewhere in the city with extremely low, one-hit health. Destroy it for a very large payout. Keep its reward separate from ordinary prop rewards and balance it as a rare event.
   - Dr. BadDude: “Someone asked about my research fund: What research fund?!”

**Shared character direction**
- Dr. BadDude is the common source or catalyst for every Toybox Event, but his role varies: sometimes he hires the player, sometimes asks for help, sometimes tries to prove a theory, and sometimes simply loses control of an experiment.
- Personality: overconfident, evasive through technicalities, oblivious to the consequences, and generous with other people's willingness to take risks. He delivers excuses sincerely, as if they are perfectly reasonable.
- Keep the humor accessible to children on the surface, with optional extra absurdity for adults. Do not rely on obscure references or long explanations.
- Use the five one-liners above as the current approved working dialogue. Preserve their wording unless the owner revises it.

Notes:
- This is a future milestone goal, not authorization to implement. The owner explicitly wants normal event/activity types implemented first and all Toybox Events kept in discussion until then.
- Toybox Events are a separate occasional spectacle layer alongside free roam and repeatable normal activities; they should remain optional and should not punish players for ignoring them.
- Reuse current systems and keep scope modest. Avoid introducing complex AI, elaborate cutscenes, voice acting or a new combat system.

### T-017 Activity board: drive-over start markers, no auto-assign
Assigned to: Claude. Owner approved 2026-11-25.
Files: `src/activities.js`, `src/props.js` (return the placed prop), `src/vehicle_update.js` (record the launch ramp id), `src/hud.js` (map marker color and edge pins only), `index.html` (skip button label and version), `tools/smoke_test.js`, `README.txt`, `ARCHITECTURE.md`, `TASKS.md`.
Why: the owner wants every activity to sit on the map as a marked start pad that the player drives onto, instead of the game assigning the next one.
Done when: with no activity running, every activity's start pad shows in the world and on the minimap; driving onto one starts it; SKIP stops it with no penalty; nothing starts on its own; still only one activity at a time.
Status: done. Owner approved after playtest on 2026-11-26.

### T-018 Smash targets and stunt jump activity types
Assigned to: Claude. Owner approved 2026-11-25.
Files: same as T-017.
Why: the remaining two approved activity types from T-001.
Done when: smash targets spawns a few marked barrels and crates near its pad and pays once when all are broken; stunt jump asks for a jump off one marked ramp with modest airtime and pays once on landing; neither has a timer or a fail state.
Status: done. Owner approved after playtest on 2026-11-26.

### T-019 More delivery locations across the city
Assigned to: Claude. Owner approved 2026-11-25.
Files: `src/activities.js`, `tools/smoke_test.js`.
Why: the five deliveries all sit in the middle of the city.
Done when: deliveries start and end in every part of the city, payouts stay in the $75 to $150 range and grow with distance, and the smoke test rejects pads that overlap buildings, rocks, ramps or each other.
Status: done. Owner approved after playtest on 2026-11-26.

### T-020 Traffic must not drive through buildings
Assigned to: Claude. Owner approved 2026-11-25.
Files: `src/vehicle_update.js`, `tools/smoke_test.js`, `ARCHITECTURE.md`, `TASKS.md`.
Why: a traffic car knocked off its lane can drive straight through buildings, because the traffic branch of `updateVehicle()` never runs building collisions.
Done when: a traffic car aimed at a building from the lawn never ends up inside it, and `tools/traffic_report.js` shows no new stuck cars.
Status: done. Owner approved after playtest on 2026-11-26.

### T-021 Toybox Events framework
Assigned to: Claude. Owner approved 2026-11-25. Part of T-015.
Files: `src/events.js` (new), `index.html` (script list, comms panel, version), `src/hud.js` (event map symbols), `src/camera_render.js` (draw hook), `src/main.js` (update hook), `src/collisions.js`, `src/vehicle_update.js`, `src/economy.js` (small hooks), `tools/smoke_test.js`, docs.
Why: shared timing, announcement, map marking and cleanup for occasional optional events.
Done when: on a fixed interval the game draws from a pool of every event plus "no event", all with equal weight; at most one event at a time; a comms panel slides out with the event name and Dr. BadDude's line; the event has a unique minimap symbol; when its timer runs out it disappears cleanly with no fail message or penalty; activities in progress keep going.
Notes (owner decisions 2026-11-25): timers only make an event vanish, never a fail state. One-liners stay; the child does not need to read them. Events appear on a timer from a pool that includes "no event", all equal weight.
Status: done. Owner approved after playtest on 2026-11-26.

### T-022 Toybox Events: City Under Attack, Tuning Ray, Reward Ring
Assigned to: Claude. Owner approved 2026-11-25. Events 1 to 3 of T-015.
Files: same as T-021.
Why: the first three approved Toybox Events.
Done when: City Under Attack places a blocky stationary creature in one of three tiers that light bumps visibly shove and that pays once when smashed; Tuning Ray places a hard-to-miss ray gate on a road near the player, and driving through it gives one of four temporary handling effects that undo cleanly without touching upgrades; Reward Ring places a golden ring on a road and driving through it gives a random permanent upgrade to the current vehicle.
Notes (owner decisions 2026-11-25): Reward Ring upgrades are permanent. Tuning Ray is opt-in (drive through it) but must be hard to miss.
Status: done. Owner approved after playtest on 2026-11-26.

### T-025 Gameplay regression and integration sweep
Assigned to: Claude; project owner playtests.
Files: relevant gameplay files, `tools/smoke_test.js`, `TASKS.md` (only as needed to document findings/fixes).
Why: With all activity types and Toybox Events arriving, ensure the core systems coexist without reward exploits, stuck states, crashes or conflicting objectives.
Done when: smoke tests cover critical activity/event transitions and regressions; owner can test free roam, all activities, events, vehicle collisions, reset/recovery and rewards without encountering a critical issue; remaining known issues are documented rather than hidden.
Notes: Fix only scoped, reproducible defects; avoid broad architecture changes.

Status: done. Owner approved after playtest on 2026-11-26.
### T-026 Backyard billboard environment
<text>Priority: P2 — implementation</text>

Assigned to: Claude; project owner reviews and playtests.
Files: environment/rendering files as required, billboard asset(s) (new), `TASKS.md`.
Why: Establish the backyard setting through a small, cohesive set of inexpensive distant and perimeter billboard props rather than a panoramic skybox.
Done when: a restrained selection of billboard scenery (e.g. fence, house silhouette, oversized garden/yard details, grass or flowers) frames the toy city and reinforces its backyard scale; placements are visually coherent, avoid interfering with driving or camera view, and remain performant on target devices.
Notes: Skybox generation/integration is dropped for now. Billboards should be simple, low-cost, non-colliding visual accents; do not add playable geometry or introduce an asset pipeline. Prioritize clear horizon composition and a seamless-feeling perimeter.
Status: done. Owner approved the backyard on 2026-11-28; flowers changed to short closed tulips in v0.29.0 (the earlier daisies and dandelions did not read well on phones).
### T-052 Start screen polish and vehicle selection
Assigned to: Claude; project owner playtests.
Files: startup screen/UI files, vehicle selection/configuration files as required, TASKS.md.
Why: The startup screen's milestone text is stale and its appearance no longer matches the game's molded-plastic UI; add a simple way to choose the player's starting vehicle.
Done when: the startup screen has a cohesive visual style matching the in-game HUD; stale milestone wording is removed entirely and replaced with a single generic Toy City description; players can browse available starting vehicles using visible arrow controls and swipe on touch; the selected vehicle is clearly shown and selection works reliably on desktop and mobile.
Notes: Keep the screen concise and child-friendly. Reuse existing vehicles and selection systems where practical; no new vehicle types or gameplay systems. Avoid clutter and preserve the existing PBR and sound settings as appropriate. Vehicle cards/selection should also give a short, child-readable explanation of each vehicle's strengths and drawbacks (e.g., what it is good at and what may make it harder to drive). Coordinate this description with T-031's handling differentiation pass so the information reflects meaningful, playtested differences; vehicle tuning and descriptions may be completed as a cohesive effort.
Status: implemented in v0.27.0 (Claude, 2026-11-28): star ratings are computed from the handling numbers and the good/tricky lines describe current handling, so T-031 only needs to revisit the text if it changes a vehicle's character.
Status: done. Owner confirmed after playtest on 2026-11-29.

### T-027 Gameplay feedback and reward clarity
<text>Priority: P3 — implementation</text>
Assigned to: Claude; project owner playtests.
Files: gameplay feedback/HUD files as required, `tools/smoke_test.js`, `TASKS.md`.
Why: Make the existing activities, smashing, deliveries, jumps, upgrades, cash and event outcomes immediately understandable and satisfying.
Done when: critical gameplay actions provide consistent, legible feedback (visual/audio only where existing systems support it), rewards are clearly communicated, and feedback does not obscure driving or stack confusingly across activities/events.
Notes: Polish existing feedback; do not add new progression or gameplay systems.
Status: implemented in v0.28.0 (Claude, 2026-11-28): audit found small rewards and big moments sharing one message line (big ones got covered within a fraction of a second), activity and event messages showing the base payout instead of the scaled one, and no visible link between rewards and the cash counter.
Status: done. Owner confirmed after playtest on 2026-11-29.

### T-028 Traffic behavior polish
Assigned to: Claude; project owner playtests.
Files: `src/vehicle_update.js`, `src/collisions.js`, related traffic files and tests as required, `TASKS.md`.
Why: Address visible traffic routing, spacing, intersection incidents, post-collision recovery and traffic interaction with buildings.
Done when: traffic recovers reliably from bumps and route deviations, does not routinely drive through buildings or remain wedged, and intersections/spacing feel credible in owner playtesting; regression checks cover fixes.
Notes: Avoid adding traffic vehicles or complex right-of-way simulation without a demonstrated need. Resolve the known post-knock building traversal if reproducible.

Status: done. Owner approved after playtest on 2026-11-26.
### T-029 Toy-playset material and lighting consistency
<text>Priority: P1 — owner playtest</text>
Assigned to: Claude; project owner reviews visually.
Files: rendering/material files and affected assets as required, `TASKS.md`.
Why: Reinforce the molded-plastic toy aesthetic across the existing cars, roads, buildings, props, ramps and upgrade pads.
Done when: a focused visual audit identifies and improves inconsistent materials/lighting using the existing renderer and procedural asset approach; the world reads as a cohesive toy playset; performance and legibility remain acceptable.
Notes: No new rendering engine, external asset pipeline, or broad visual rebuild. Make a few targeted improvements and review them in-game.
Status: done. Owner approved the visual direction after playtest on 2026-11-28 (no issues on iPad mini 6). History: first pass implemented in v0.24.0 (owner asked 2026-11-27: world looks washed out, wants glossy plastic). Fixed the shader causes of the washout, separated glossy toys from a satin play mat, shared look for both lighting modes, brighter lawn and vehicle paint. Awaiting owner visual review. Second pass in v0.25.0 (owner approved 2026-11-28): rounded-edge lighting on all blocks and cylinder rims, contact shading, clearcoat and wrap lighting, and a knitted play-mat lawn using a baked bump map. Awaiting owner playtest, especially on a phone.

### T-030 Free-roam discovery and world layout review
Assigned to: project owner / ChatGPT design; Claude only for approved placement changes.
Files: world/prop/activity placement files and `TASKS.md` if implementation is authorized.
Why: Ensure free driving is rewarding through discoverable ramps, pads, props and activity locations without constant objective prompts.
Done when: owner reviews a representative drive through all districts and identifies concrete placement/readability issues; only approved, specific adjustments are implemented and playtested.
Notes: Design/review task first; do not expand the map or add new systems by default.

### T-031 Existing vehicle handling differentiation pass
<text>Priority: P4 — implementation</text>
Assigned to: Claude; project owner playtests.
Files: vehicle handling/configuration files and tests as required, `TASKS.md`.
Why: Make current vehicles feel distinct through their existing handling, weight, acceleration, traction, braking and impact behavior.
Done when: owner can identify meaningful handling differences between current vehicles in play; tuning is regression-tested and remains fun/controllable on keyboard and touch.
Notes: Tune existing vehicles only; no new vehicle fleet in this task.
Status: done. Owner confirmed after playtest on 2026-11-28.

### T-032 Dr. BadDude event presentation
Assigned to: ChatGPT (design/assets); Claude (integration), with owner approval.
Files: portrait asset(s) (new), event/HUD files as required, `TASKS.md`.
Why: Give Toybox Events a recognizable character presentation using the approved Dr. BadDude design.
Done when: the portrait is presented consistently in appropriate event announcements or results, with legible dialogue and layout on desktop and mobile; no cutscene or character animation system is introduced.
Notes: Static portrait is the baseline; animated portrait/GIF is optional and must not block the task.
Status: done. Implemented in v0.23.0 (portrait, alarm sound, red tint, creature screen shake); owner confirmed on 2026-11-28 ("just about perfect").

### T-033 Camera comfort and recovery polish
Assigned to: Claude; project owner playtests.
Files: camera and vehicle/recovery files as required, `tools/smoke_test.js` if applicable, `TASKS.md`.
Why: Improve camera comfort and robustness during driving, collisions, jumps, vehicle switching and recovery.
Done when: camera smoothing and positioning are comfortable, avoid persistent clipping or disorienting transitions, and recovery returns the player to a usable state; owner playtests representative situations.
Notes: Keep the current camera design; avoid a camera-system rewrite.

Status: done. Owner approved after playtest on 2026-11-26.
### T-034 Lightweight sound-effects pass
Assigned to: project owner / ChatGPT (asset/design); Claude (integration).
Files: sound assets (new), audio/gameplay/UI files as required, `TASKS.md`.
Why: Add restrained audio feedback to reinforce driving, collisions, prop destruction, rewards, activities, upgrades and Toybox Events.
Done when: a small cohesive set of sounds is integrated at appropriate moments, volume is conservative, audio can be muted/adjusted, and audio does not interfere with play or performance.
Notes: Prefer free/licensable or original assets with clear provenance. Do not make sound production a blocker for other polish.
Status: done. Owner approved after playtest on 2026-11-28.

### T-035 HUD motion and transition polish
<text>Priority: P5 — later polish</text>
Assigned to: Claude; project owner reviews.
Files: HUD/UI files as required, `TASKS.md`.
Why: Add restrained motion to existing notifications, activity/event transitions, rewards and minimap indicators to improve clarity and presentation.
Done when: existing UI feedback has consistent, brief transitions where useful; animation remains readable, does not distract from driving, and behaves correctly at mobile and desktop layouts.
Notes: Only animate existing UI; no HUD redesign or motion-heavy effects.

### T-036 Optional backyard billboard expansion (deferred)
Assigned to: project owner; Claude for approved implementation.
Files: environment files and asset(s) (new) as required, `TASKS.md`.
Why: Expand the backyard billboard set only if playtesting confirms the first pass needs more depth or variety.
Done when: additional billboard accents measurably improve composition without clutter or performance cost.
Notes: Follow-on to T-026; do not implement unless the owner requests it after playtesting.

### T-037 Input, accessibility and device usability audit
Assigned to: project owner playtests; Claude for approved fixes.
Files: input/HUD files as required, `tools/smoke_test.js`, `TASKS.md`.
Why: Review control clarity, mobile touch conflicts, UI scale/readability, audio controls and recovery usability across supported devices.
Done when: owner checks keyboard and touch play; critical usability problems are documented and fixed with targeted changes; controls and essential information remain usable at tested screen sizes.
Notes: Audit first and fix demonstrated issues; no new input modes by default.

### T-038 Activity board shows three pads: one of each type
Assigned to: Claude. Owner approved 2026-11-25.
Files: `src/activities.js`, `tools/smoke_test.js`, `index.html` (version), `README.txt`, `ARCHITECTURE.md`, `TASKS.md`.
Why: owner playtest found pads too close together in some areas. Instead of moving them, show fewer at once.
Done when: only three start pads are active and shown at a time, one delivery, one smash and one stunt, chosen at random and spread apart; finishing or skipping an activity draws a new three; the activity just finished or skipped is not in the next draw.
Status: done. Owner approved after playtest on 2026-11-26.

### T-039 Event draw weighting and a test switch
Assigned to: Claude. Owner approved 2026-11-25.
Files: `src/events.js`, `tools/smoke_test.js`, `README.txt`, `ARCHITECTURE.md`, `TASKS.md`.
Why: in playtest the Tuning Ray never came up. Purely random draws can leave one option out for a long time, and there was no quick way to test a specific event.
Done when: every option in the pool (each event and "no event") starts at equal weight; each time an option is drawn its weight halves; once every option has been drawn at least once, all weights reset. Adding `?event=<id>` to the page address starts that event as soon as play begins (optionally `&effect=` for the ray and `&tier=` for the creature), with no visible change for normal play.
Status: done. Owner approved after playtest on 2026-11-26.

### T-040 Tuning Ray rework after playtest
Assigned to: Claude. Owner approved 2026-11-25.
Files: `src/events.js`, `src/vehicle_update.js`, `src/collisions.js`, `tools/smoke_test.js`, `index.html` (version), `README.txt`, `ARCHITECTURE.md`, `TASKS.md`.
Why: owner playtest of the ray effects. Turbo Overload felt slow, Tank Treads felt like a downgrade, Super Springs should hop higher, and Dr. BadDude's line implied the effect applied without driving through anything.
Done when: the line reads "This will make your car at least 37% better. I just need to measure at what!"; Turbo Overload gives 100 mph and huge acceleration for a few seconds, then eases back down; Tank Treads is replaced by a more fun modifier; Super Springs hops about twice as high; Soap Tires is unchanged.
Notes (owner decisions 2026-11-25): Soap Tires is fun as is. Replacement modifier chosen by Claude: Boing Bumpers (walls and vehicles bounce the car off hard with a hop); the owner can swap it after playtest.
Status: done. Owner approved after playtest on 2026-11-26.

### T-041 Mobile steering is too touchy
Assigned to: Claude. Owner approved 2026-11-26 (bug found in mobile playtest; fix before new tasks).
Files: `src/input.js`, `tools/smoke_test.js`, `index.html` (version), `README.txt`, `ARCHITECTURE.md`, `TASKS.md`.
Why: on touch, steering jumps from straight to full lock, so driving straight is nearly impossible. The swipe stick was on/off: about 10 px of sideways drift gave full steering, the same as holding A or D.
Done when: the touch stick steers in proportion to how far it is pushed sideways, with a dead zone large enough for a wobbling thumb to drive straight and a gentle curve near center; keyboard steering is unchanged.
Status: done. Owner approved after playtest on 2026-11-26.

### T-042 Tuning Ray: more dramatic effects
Assigned to: Claude. Owner approved 2026-11-26 (mobile playtest notes).
Files: `src/events.js`, `src/vehicle_update.js` (speed limit hook), `tools/smoke_test.js`, `index.html` (version), `README.txt`, `ARCHITECTURE.md`, `TASKS.md`.
Why: Turbo Overload's speed was right but too short; Super Springs and Boing Bumpers were not dramatic enough.
Done when: Turbo Overload lasts three times as long (18 s); Super Springs hops at least three times as high; Boing Bumpers throws the car away from what it hit clearly harder and faster.
Status: done. Owner approved after playtest on 2026-11-26.

### T-043 Tuning pad: gentle stop, and a close button
Assigned to: Claude. Owner approved 2026-11-26 (mobile playtest notes).
Files: `src/economy.js`, `src/vehicle_update.js` (one hook), `index.html` (close button, its style, version), `tools/smoke_test.js`, `README.txt`, `ARCHITECTURE.md`, `TASKS.md`.
Why: it is hard to stop on the gold pad, and on some screen sizes the tuning panel covers the touch controls so the player cannot drive away.
Done when: near the pad, a coasting car is gently pulled onto it and slowed to a stop; any gas, reverse or boost breaks free with no resistance; the panel has a close (X) button that hides it until the car leaves the pad area.
Status: done. Owner approved after playtest on 2026-11-26.

### T-045 Bigger City Under Attack creatures
Assigned to: Claude. Owner approved 2026-11-26.
Files: `src/events.js`, `tools/smoke_test.js`, docs.
Why: playtest: the child called the creatures "tiny". The large one (about 8 units) was shorter than the smallest building (9; median 18).
Done when: creatures are about 12, 18 and 28 units tall (small, medium, large) with colliders to match, take more hits to smash, keep the light bump behavior, and still find spawn spots clear of buildings and streets. Payouts stay as set in T-044.
Status: done. Owner approved after playtest on 2026-11-27.

### T-046 Toybox Event: Treasure
Assigned to: Claude. Owner approved 2026-11-26. Event 5 of T-015.
Files: `src/events.js`, `src/hud.js` (map symbol), `tools/smoke_test.js`, docs.
Why: the last two T-015 events. Owner: unique treasure-chest model, $1,000 payout; lowered to $500 on 2026-11-27 after playtest (two chests bought 70 mph).
Done when: a treasure chest appears on open ground with one-hit health; smashing it pays $500 once with no ordinary prop cash; it has its own map symbol; it joins the equal-weight pool and vanishes cleanly on its timer.
Status: done. Playtested and approved by the owner on 2026-11-28.

### T-047 Toybox Event: Rival
Assigned to: Claude. Owner approved 2026-11-26. Event 4 of T-015.
Files: `src/events.js`, `src/collisions.js` (one hook), `src/hud.js` (map symbol), `tools/smoke_test.js`, docs.
Why: the last two T-015 events.
Done when: one traffic car becomes a marked rival; wrecking into it enough times before the timer runs out pays once; it reuses normal vehicle collisions; on timeout it quietly becomes ordinary traffic again.
Status: done. Owner played two Rival events on 2026-11-29 and confirmed it works.

### T-048 More physics props across the city
Assigned to: Claude. Owner approved 2026-11-26.
Files: `src/props.js` (placement data), `src/camera_render.js` and `src/shadows.js` only if draw cost needs distance culling, `tools/smoke_test.js`, docs.
Why: all 28 props were in the city center.
Done when: crates and barrels stand in small groups in every district, off streets, ramps, buildings and activity pads, without starving creature spawn spots or hurting frame cost noticeably.
Status: done. Owner approved after playtest on 2026-11-27.

### T-049 Economy automated testing
Assigned to: Claude. Owner approved 2026-11-26.
Files: `tools/economy_report.js` (new), docs.
Why: the T-044 rebalance needs more thorough testing; the soak test showed crashing earning about as much as activities.
Done when: a headless tool reports earnings per minute by source for several play styles, time to afford each upgrade, and checks for exploits; findings are logged for the owner and ChatGPT. Balance numbers are not changed in this task (T-044 is ChatGPT's).
Status: done. Tool and findings in v0.22.0; the wall-ramming fix (T-050) is approved.

### T-050 Crash bonus cooldown per surface
Assigned to: Claude. Owner approved 2026-11-27 (the owner asked for a short cooldown; T-044 is ChatGPT's, this is one rule added on top of it).
Files: `src/economy.js`, `tools/smoke_test.js`, docs.
Why: T-049 found ramming the same wall pays about $738 a minute, roughly three times activities.
Done when: the same surface (one building, one vehicle pair) pays a crash bonus at most once per short cooldown; crash sounds and other rewards are unaffected; the economy report shows the new wall rate.
Status: done. Owner approved after playtest on 2026-11-28.

### T-051 Background music and sound mix
Assigned to: Claude. Owner asked 2026-11-27 after playtesting v0.23.0 ("the sounds highlight the lack of music"; "the engine noise is much louder than just about everything else").
Files: `src/music.js` (new), `assets/music/` (new), `src/audio.js`, `src/events.js`, `index.html`, `tools/smoke_test.js`, `ASSET_CREDITS.txt`, docs.
Done when: free-to-use (CC0) upbeat music plays and crossfades between tracks; a tenser track plays during Dr. BadDude's events; music can be turned off on its own (button and N); the engine sits under the other sounds and the effects are evened out; tracks stream rather than decode whole into memory.
Status: done. Owner approved after playtest on 2026-11-28 (music good, mix good after the 10 dB cut).

### T-053 Playtest fixes from 2026-11-28 (phones, backyard house, tuning pad)
Assigned to: Claude. Owner asked 2026-11-28 (owner and a new playtester on an iPhone 16e).
Files: `index.html`, `src/start_screen.js`, `src/feedback.js`, `src/backyard.js`, `src/world_config.js`, `src/world_city.js`, `src/economy.js`, `src/shadows.js`, `src/camera_render.js`, `tools/smoke_test.js`, docs.
Done when: on phones the start card does not hide the vehicle; the cash total is never cut off; the house has padded windows and a front door and stands in front of the fence; the tuning ramp clears the sidewalk and a floating arrow marks the pad.
Status: done. Owner confirmed after playtest on 2026-11-28.

### T-054 Get-unstuck button
Assigned to: Claude. Owner asked 2026-11-28.
Files: `src/unstuck.js` (new), `index.html`, `src/main.js`, `src/input.js`, `tools/smoke_test.js`, docs.
Why: a young driver can wedge the car against buildings or props with no quick way out.
Done when: a button appears only after the car has not moved for several seconds while the player tries to drive; pressing it (or R) puts the car back on the nearest clear road, facing along it; it never shows during normal driving.
Status: done. Owner confirmed after playtest on 2026-11-28.

### T-055 Data-driven map, phase 1
Assigned to: Claude. Owner asked 2026-11-28 ("let's do phase 1, the randomization can be deferred").
Files: `src/map_grid.js` (new), `tools/map_snapshot.js` (new), `src/world_config.js`, `src/world_city.js`, `src/props.js`, `src/events.js`, `src/economy.js`, `src/camera_render.js`, `src/shadows.js`, `src/collisions.js`, `src/activities.js`, `index.html`, `tools/smoke_test.js`, docs.
Why: make new props and scenery easy to add and set up for semi-random maps later.
Done when: one shared grid decides where things may go; ramps (including the tuning ramp with its pad and functions) are reusable and placed by one line; props, trees and rocks come from registries; the map is unchanged (snapshot identical).
Status: done. Owner checked v0.30.0 on 2026-11-28 ("things still seem to be working"). Phase 2 (random maps) dropped by the owner.

### T-056 Street lamps only beside roads
Assigned to: Claude. Owner asked 2026-11-28 ("street lights can appear in the middle of nowhere").
Files: `src/world_city.js`, `tools/smoke_test.js`, docs.
Why: the old lamps lined a crossroad at x = 6 that no longer exists, so they stood in the grass.
Done when: every lamp stands on a sidewalk beside a road with its arm and light reaching over the road, none at junctions, in buildings or ramps.
Status: done. Owner confirmed after playtest on 2026-11-28.

### T-057 Pillow hills and per-pixel haze
Assigned to: Claude. Owner asked 2026-11-28 after seeing a local mockup ("go ahead and do that with the haze fix and keep the hills data driven").
Files: `src/world_config.js`, `src/world_streets.js`, `src/camera_render.js`, `src/renderer.js`, `index.html`, `tools/smoke_test.js`, docs.
Why: first step toward verticality (raised decks, rooftops or a bridge may follow after playtest).
Done when: hills are one-line data entries; cars, props, trees and shadows follow them; the camera never sinks into one; the lawn and hills shade the same with no seam.
Status: done. Owner confirmed after playtest on 2026-11-28.

### T-058 Semi camera, trailer hops, lamp flicker
Assigned to: Claude. Owner asked 2026-11-28 after playtesting with the semi.
Files: `src/camera_render.js`, `src/vehicles.js`, `src/collisions.js`, `src/world_city.js`, `index.html`, `tools/smoke_test.js`, docs.
Done when: the semi's chase camera shows the whole rig; Super Springs hops lift the trailer with the cab; no flicker on the lamp poles.
Status: done. Owner confirmed after playtest on 2026-11-28.

### T-059 Backlog cleanup, tighter traffic turns, four more tuning pads
Assigned to: Claude. Owner asked 2026-11-29.
Files: `src/world_config.js`, `src/economy.js`, `src/world_city.js`, `src/shadows.js`, `src/hud.js`, `src/vehicle_update.js`, `src/vehicles.js`, `game.js` (removed), `index.html`, `tools/smoke_test.js`, `README.txt`, docs.
Done when: four more tuning pads near (not at) the city corners, each fully working (pad, stop assist, panel, arrow, shadows) and shown on the minimap; traffic steering cap 2.6 rad/s; unused `game.js` removed; README launch/test instructions current; settled backlog items closed.
Status: done. Owner confirmed after playtest on 2026-11-29.

### T-060 Renderer speedups (battery and heat)
Assigned to: Claude. Owner asked 2026-11-29 ("worth it even if it runs well: less battery used and heat").
Files: `src/renderer.js`, `src/shadows.js`, `src/vehicles.js`, `src/main.js`, `index.html`, `tools/smoke_test.js`, docs.
Done when: fewer WebGL calls per frame with an identical picture; no wasted frames on high refresh screens.
Status: done. Owner confirmed after playtest on 2026-11-29.

### T-061 Smashable street lamps; bigger, solid trees
Assigned to: Claude. Owner asked 2026-11-29 after playtesting.
Files: `src/world_city.js`, `src/collisions.js`, `src/physics.js`, `src/shadows.js`, `src/renderer.js`, `src/map_grid.js`, `src/vehicles.js`, `src/camera_render.js`, `src/activities.js`, `src/events.js`, `index.html`, `tools/smoke_test.js`, docs.
Done when: lamps break when driven into (no physics, low payout); trees about 3x to 4x taller with solid trunks, kept clear of roads, sidewalks and activity spots.
Status: done. Owner confirmed after playtest on 2026-11-29. Street lamps "feel particularly good to smash" and draw players into exploring.

### Release 1.0.0 (2026-11-29)
The owner declared the game complete at v1.0.0 after playtesting every feature. Nothing is awaiting playtest. Future work should come from watching the child play: what he returns to, ignores or asks for. If the city ever feels too quick to see, the owner's playtest suggests small things to discover around the map (hidden toys, rare props, a secret ramp) rather than new systems.

### T-062 iPhone Safari: page zoom and freezing
Assigned to: Claude. Owner reported 2026-11-29 from an older iPhone: the game "keeps freezing in this spot" and the UI breaks (screenshot: page zoomed in).
Files: `index.html`, `src/input.js`, `src/core.js`, `tools/smoke_test.js`, docs.
Done when: double tap and pinch no longer zoom the page; lost graphics show a Reload card instead of a frozen picture.
Status: done (owner 2026-11-29). The iPhone's real problem turned out to be a saved DESKTOP layout choice; see T-063.

### T-063 Remove the HUD layout override
Assigned to: Claude. Owner asked 2026-11-29: the child's iPhone was stuck in the desktop layout; the override was only ever for testing.
Files: `index.html`, `src/input.js`, `tools/smoke_test.js`, docs.
Done when: no layout button; layout always chosen from the device; any saved choice cleared.
Status: implemented in v1.0.2; its rollout hit a stale-cache start error, fixed in T-064.

### T-064 Stale cached scripts after updates; remove the start message
Assigned to: Claude. Owner reported 2026-11-29: "game could not start: null is not an object evaluating startbtn.disabled" after v1.0.2; also asked to remove the "Your car is ready" message.
Files: `index.html`, `src/core.js`, `tools/smoke_test.js`, docs.
Done when: scripts are fetched fresh for each version; the first error is what shows; no start message.
Status: implemented in v1.0.3; awaiting owner check.

## Unnumbered backlog

- Renderer, optional follow-up to T-060: the matrix helpers (`matMul`, `modelMatrix`) still allocate a small array per call (several hundred a frame). Only worth it if a device shows garbage-collection stutter.
- Intersection yielding: remaining traffic incidents are crossing and oncoming contacts at intersections. Fixing them needs right-of-way rules, which is a design decision before it is a coding task.
- Add more smashable physics props in selected districts, using deterministic placement and keeping streets/ramps clear.
- Parked (owner 2026-11-29, no strong feelings): cosmetic rewards (vehicle colors, stickers, city decorations).
- Treat the flying/hover car as a late-game capstone, not part of the first objective milestone.
- Optional: convert `src/` to ES modules only if the shared global scope becomes a real problem.

## Done

- **Shelved (owner, 2026-11-29):** run-based gameplay. It works against the low-stress kids' environment the game is going for.
- **Closed backlog items (owner, 2026-11-29):** tighter traffic turns (done in T-059); traffic amount (24 feels right); activity tuning (feels good, reopen only if playtests show problems); upgrade access (four more pads in T-059); toy-playset visual direction (done by the plastic, bevel and knit mat work); driving assist (covered by T-031 handling and T-054 unstuck); stale README and unused `game.js` (T-059).

- **T-016 Smoke test harness repair:** the prop regression checks returned objects instead of JSON, so the test crashed before checking anything. Fixed 2026-11-25; the smoke test runs again.
- **T-002 — Optional activity system v1:** Added the optional delivery activity loop with visible guidance, completion feedback and cash payout; owner playtested the loop repeatedly and confirmed it is fun.
- **T-004 — Upgrade ramp side-wall fix:** Corrected the ramp geometry so the right wall follows the slope without a fin or gap; owner confirmed in-browser.
- **T-005 — Ramp and tuning-pad shadow fix:** Aligned shadows to ramp surfaces and cleared the tuning pad; owner confirmed in-browser. A narrow visual artifact can remain where a shadow crosses a ramp's vertical side wall.
- **T-006 — First traffic-routing pass:** Added four fixed district circuits and lane distribution; superseded by T-007's intersection-based routing.
- **T-007 — Intersection-based traffic AI:** Replaced closed loops with seeded grid navigation, turns and distributed starts; owner confirmed collision recovery at intersections.
- **T-008 — Pickup-truck traffic fleet:** Added 12 AI pickups alongside 12 compact cars for 24 persistent traffic vehicles; smoke test passed and owner reported no major slowdown on phone/laptop.
- **T-009 — Traffic following:** Improved traffic behavior behind slower vehicles; owner playtested and reported no blocking behavior.
- **T-010 — Dead-code cleanup and performance:** Removed unused code; behavior fingerprint and smoke tests passed, with lower headless physics CPU cost.
- **T-011 — Traffic speed variation and weighted rerouting:** Added varied traffic speeds and route choices; owner playtested the traffic behavior.
- **T-012 — HUD, minimap and mobile controls:** Established the molded dashboard, fixed world-oriented minimap, desktop/mobile profiles and touch controls.
- **T-013 — Compact dashboard and objective strip:** First compact stacked layout; superseded by T-014's side-by-side map/objective arrangement.
- **T-014 — Side-by-side minimap and objective panel:** Enlarged the minimap and placed objective details beside it; merged as v0.16.4 in PR #8 and approved by the owner.
- **2026-11-23 — Source refactor:** Split the monolithic `game.js` into 18 files under `src/`, added smoke-test tooling and project documentation; gameplay behavior was preserved in headless comparison.


### T-044 Economy progression rebalance
Assigned to: ChatGPT (direct implementation); project owner playtests.
Files: `src/economy.js`, `src/activities.js`, `src/events.js`, `TASKS.md`.
Why: Upgrade prices outpaced flat activity and event rewards, making higher-tier progression increasingly slow.
Done when: upgrade prices use a gentle geometric curve; session-wide paid upgrade milestones scale activity and City Under Attack cash rewards; activity base payouts and event rewards are tuned; crash bonus caps are reduced; prop destruction reward and exploit protections remain unchanged.
Status: done. Owner approved after playtest on 2026-11-28 ("everything goes at a good clip").
Notes: Free Reward Ring upgrades do not count as paid progression milestones. Session multiplier tiers: 1.00x (0-2), 1.35x (3-5), 1.70x (6-8), 2.10x (9-11), 2.50x (12+). Crash bonuses are not scaled.
