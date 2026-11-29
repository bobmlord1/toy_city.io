TOY CITY (FREE ROAM CAR PLAYGROUND) - VERSION 1.0.3

A toy-city driving game for the browser: drive toy cars, pickups and a semi around a play-mat city, jump ramps, smash crates, run activities and spend your cash on upgrades at the gold tuning pads.

WHAT'S IN 1.0
- A play-mat city: knit grass, glossy plastic buildings, pillow hills, big toy trees, street lights, and a backyard with a house, fence and tulips around the edge.
- Three vehicles to choose from on the start screen (compact car, pickup truck and a semi with its trailer), each with its own handling.
- 24 traffic cars and pickups driving the streets.
- 24 optional activities: deliveries, smash jobs and stunt jumps over three stunt ramps. Nothing is timed and nothing can be failed.
- Smash crates, barrels and street lights for cash.
- Five gold tuning pads to spend cash on top speed, acceleration and impact upgrades.
- Dr. BadDude's Toybox Events: City Under Attack, Tuning Ray (Soap Tires, Super Springs, Turbo Overload, Boing Bumpers), Reward Ring, Treasure and Rival.
- Music, sound effects, a minimap, keyboard and touch controls, and a "get unstuck" button that appears if the car is stuck.

HOW TO PLAY LOCALLY
1. In this folder run:  python3 -m http.server
2. Open http://localhost:8000 in a browser.
Do not open index.html directly using file://. The game loads its vehicle models and sounds from the assets folder, and browsers block that from file URLs.

HOW TO TEST
- npm install jsdom (once), then: node tools/smoke_test.js
- Other tools in tools/ (soak test, traffic, handling and economy reports, map snapshot) say how to run them at the top of each file.
- Project docs: DESIGN.md, ARCHITECTURE.md, TASKS.md, AGENTS.md, agent_comments.md.

ASSET LICENSE
Compact Car, Pickup Truck, Semi Truck and trailer geometry are adapted from the Grab3D Cozy Vehicles collection, dedicated under CC0 1.0.
CC0 legal text: https://creativecommons.org/publicdomain/zero/1.0/
Publisher: https://grab3d.com/kits/cozy-vehicles/
Sound and music credits: ASSET_CREDITS.txt

CHANGE HISTORY (oldest first)

Version 0.9 changes:
- World expanded to a 4x4 layout of the original play area.
- Connected avenue grid and perimeter traffic circuit.
- Twelve persistent traffic vehicles follow the city loop and can be knocked off line.
- Added varied low-rise, mid-rise and tower buildings across the expanded districts.

Wheel animation update (between 0.9 and 0.11):
- Imported toy vehicles now have separately animated wheels.
- Front wheels steer with A/D and the arrow keys.
- Wheel rotation follows signed forward/reverse speed.
- The semi tractor has six animated wheels; its trailer has four independently animated wheels.
- The pickup, compact car and traffic cars all animate their wheels.

Version 0.11 changes:
- Replaced the rolling terrain with a single flat green baseplate.
- Rebuilt streets from reusable box-based road, intersection, sidewalk and corner modules.
- Street layout is data-driven; each placed pavement module registers its matching ground-support collider.
- Road runs use discrete chunks and dedicated intersection boxes to avoid overlapping top surfaces.

Version 0.11.2 changes:
- Code refactor only, no gameplay changes. The old single game.js was split into files in src/ (load order is listed in index.html); game.js itself was removed in 0.32.0.
- Added DESIGN.md, ARCHITECTURE.md, TASKS.md, AGENTS.md and agent_comments.md for the multi-agent workflow.
- Added tools/smoke_test.js (run: npm install jsdom, then node tools/smoke_test.js).
- To run locally: python3 -m http.server, then open http://localhost:8000

Version 0.12.0 changes:
- Optional delivery activities: drive to the package beacon, then to the marked house for a cash payout. No timers or penalties. Press G or tap SKIP to get a different one.

Version 0.12.1 changes:
- Fixed a stray fin and a hole in the upgrade ramp's right side wall.
- Fixed vehicle and prop shadows clipping through ramps and the tuning pad.

Version 0.13.0 changes:
- Replaced the single perimeter traffic loop with four fixed district circuits.

Version 0.14.0 changes:
- Traffic now starts at varied, seeded road locations across the full city grid.
- Traffic chooses to continue, turn left or turn right at intersections and can travel between districts.
- The traffic fleet remains at twelve persistent cars; no spawning or despawning was added.
Version 0.15.0 changes:
- Increased moving AI traffic from 12 to 24 persistent vehicles: 12 compact cars plus 12 pickup trucks.
- Pickup traffic uses four body paint variants, a larger collision footprint and slightly lower cruising speeds.
- All 24 vehicles share the seeded intersection-grid navigation, varied starting locations and collision recovery.
- Moving AI semis are deferred until the route controller can account for the combined tractor-trailer footprint through turns.

Version 0.15.1 changes:
- Traffic cars now slow down for a slower car ahead in the same lane instead of ramming it.
- Performance: collision checks skip far-away objects (physics cost per frame is about 3x lower) and the HUD only updates text when it changes.
- Removed unused old traffic loop code.

Version 0.15.2 changes:
- Traffic top speeds now vary by up to 5 mph either way, chosen at random each time the game loads.
- A car stuck behind a slower car is less likely to take the same exit at the next intersection, and less likely again at each following one.


Version 0.16.0 (T-012 first HUD pass):
- Added the top-center molded dashboard, integrated objective map, Auto / Desktop / Mobile profiles and invisible mobile swipe controls.

Version 0.16.1 (T-012 HUD refinement branch):
- Replaced the counter-rotating heading-up map with a fixed world-oriented map and a vehicle marker that rotates with the car.
- Added a circular digital speed gauge and strengthened the approved aqua, yellow, coral and green accents across the molded-plastic interface.
- Moved the PBR lighting selector to the startup screen; it is no longer part of the driving HUD.
- Added smoke-test coverage for map orientation, speed-gauge markup and startup-only lighting placement.
- Automated smoke testing and real browser/touch playtesting are still required.

Version 0.16.2:
- Made the speed gauge optional at runtime; older/cached page markup falls back to a numeric MPH readout instead of stopping the game loop.
- Versioned dynamic game-script URLs to reduce stale HTML/script combinations.


Version 0.16.3 (T-013 compact dashboard):
- Cut the dashboard's vertical footprint to roughly half by arranging vehicle and cash telemetry in compact side panels.
- Moved the active delivery instruction, distance and SKIP action into a reserved strip immediately above the minimap.
- Kept the objective strip's space reserved so the dashboard does not jump when an activity appears or clears.


Version 0.16.4 (T-014 side-by-side map/objective layout):
- Placed the integrated minimap beside the objective information and SKIP control instead of stacking the objective above a very short map.
- Enlarged the minimap while keeping the compact top dashboard; desktop and mobile have separate map/objective column sizing.
- The objective panel keeps its column reserved when hidden, so the dashboard does not shift when an activity starts or ends.


Version 0.17.0 (T-016 to T-019 activities):
- Activities are no longer handed out one after another. Every activity now has a marked pad in the city and on the minimap; drive onto one to start it. SKIP stops it at any time with no penalty.
- New smash targets activity: break the marked barrels and crates that appear by the pad.
- New stunt jump activity: drive off the marked ramp fast enough for a good jump.
- Deliveries now cover the whole city: 17 routes, paying more for longer trips.
- Fixed the headless smoke test, which had stopped running after the prop changes.

Version 0.18.0 (T-020 to T-022 Toybox Events):
- Dr. BadDude's Toybox Events: every so often something surprising may appear in the city. A message slides in from the side and the event gets its own symbol on the map. Events are optional and simply vanish when their time is up.
- City Under Attack: smash a giant toy creature (three sizes) for a big payout. It is very light, so even small bumps push it around.
- Tuning Ray: drive through the ray gate for 25 seconds of Soap Tires, Super Springs, Turbo Overload or Tank Treads.
- Reward Ring: drive through the golden ring for a free permanent upgrade.
- Traffic cars knocked onto the grass no longer drive through buildings.

Version 0.19.0 (T-038, T-039):
- Only three activity markers are on the map at a time: one delivery, one smash and one stunt, spread out across the city. Finishing or skipping one brings up a new three.
- Toybox Events now take turns better: once an event has appeared it becomes less likely until every option has had a turn, so none goes missing for long.
- For testing: add ?event=tuningRay (or cityAttack, rewardRing) to the page address to start that event right away. Extras: &effect=soapTires, superSprings, turboOverload or tankTreads for the ray, and &tier=small, medium or large for the creature.

Version 0.20.0 (T-040 Tuning Ray rework):
- Turbo Overload is now wild: 100 mph and huge acceleration for 6 seconds, then the car eases back to normal speed.
- Super Springs hops about twice as high.
- Tank Treads is gone. New: Boing Bumpers. Hit a wall or another car and you bounce off with a BOING.
- Dr. BadDude's Tuning Ray line now reads: "This will make your car at least 37% better. I just need to measure at what!"
- Test switch effect names: soapTires, superSprings, turboOverload, boingBumpers.

Version 0.21.0 (T-025, T-028, T-033 fixes):
- Getting out of a car anywhere in the city now leaves you next to it. Before, outside the center you appeared far away and could never get back to that car.
- Crates, barrels and Dr. BadDude's creature can no longer be pushed off the edge of the map.
- Traffic slows down for corners, so cars stay in their own lane after turning and crash into each other less.
- The camera keeps up at Turbo Overload speed and no longer ends up inside buildings.
- For developers: tools/soak_test.js runs long randomized play and reports problems.

Version 0.21.1 (T-041):
- Touch steering is now gradual: slide a little for a small turn, all the way for a sharp one. Small wobbles of your thumb no longer swerve the car, so driving straight is easy.

Version 0.21.2 (T-042):
- Turbo Overload lasts 18 seconds (three times as long).
- Super Springs hops about three times higher.
- Boing Bumpers throws you back much harder and farther when you hit something.

Version 0.21.3 (T-043):
- The tuning pad now helps you stop on it: let go of the gas near the pad and the car gently rolls onto it and stops. Press gas or reverse to drive away any time.
- The tuning panel has an X button (or press Escape) to close it, so it never blocks the touch controls. It comes back the next time you drive onto the pad.

Version 0.22.0 (T-045 to T-049):
- City Under Attack creatures are now giant: about as tall as a house, an apartment block, or most of a tower. They take more hits to smash but still slide around when you bump them.
- New Toybox Event, Treasure: smash Dr. BadDude's treasure chest in one hit for $1,000.
- New Toybox Event, Rival: one traffic car is marked. Ram it three times before time runs out.
- Crates and barrels now stand in every part of the city, not just the center.
- Test switch: ?event=treasure and ?event=rival also work.
- For developers: tools/economy_report.js measures how fast each way of playing earns money.

Version 0.22.1:
- Treasure now pays $500 (was $1,000, which bought upgrades too quickly).

Version 0.23.0:
- Sound effects: engine and tire skid, crashes, smashes, coins, upgrades, activities, Dr. BadDude's events and more. The round button under the dashboard (or the M key) switches between normal, quiet and off. Free CC0 sounds, mostly by Kenney; see ASSET_CREDITS.txt.
- Dr. BadDude now has a portrait in his messages. When one of his events starts, an alarm sounds and the screen turns dark red until the event ends. A monster arriving shakes the screen.
- Ramming the same wall or car again only pays a crash bonus after 8 seconds.
- Treasure line: "The government asked about my research fund: What research fund?!"

Version 0.23.1:
- Music: five upbeat tracks that blend into each other, and a tenser one while Dr. BadDude's events run. The note button under the sound button (or the N key) turns music on or off. Free CC0 music from OpenGameArt; see ASSET_CREDITS.txt.
- Sound mix: the engine is much quieter, and quiet effects such as coins, upgrades and the Reward Ring are louder, so everything sits at a similar level.

Version 0.23.2:
- Everything (sounds and music) is 10 dB quieter on both the normal and quiet settings.

Version 0.24.0:
- Brighter, more colorful toy look. Toys are glossy plastic with a soft sheen at the edges; the ground and roads are a satin play mat instead of shiny (no more big white glare). A stronger sun gives every block a clearly lit side and shaded side, and colors no longer fade toward grey. Cars have brighter paint and the grass is a play-mat green. Simple and advanced lighting now look the same apart from highlight detail.

Version 0.25.0:
- Toy blocks have softly rounded edges that catch the light, and buildings, crates and barrels look like they sit on the mat (soft shading where they meet the ground).
- A sharper, shinier highlight layer on plastic surfaces.
- The grass is now a knitted play mat: rows of yarn stitches with twisted strands, made with a small tiling bump map.

Version 0.26.0:
- The city is a play mat in a backyard: real lawn with mowing stripes around the mat, tall grass along its edges, giant daisies and dandelions, a wooden fence, the house, trees, bushes and a sandbox. Scenery only: you cannot drive off the mat.

Version 0.27.0:
- New start screen in the game's toy style, called Toy City. Choose your starting ride (compact, pickup or semi) with the arrows, the arrow keys or a swipe; each shows Speed, Turning and Strength stars and what it is good at and tricky at. The chosen vehicle is on display behind the card. Your choice is remembered.

Version 0.28.0:
- Clearer rewards. Crash, smash and air time cash pop up in a yellow chip under the cash counter, adding up when they come quickly (COMBO), and the counter rolls up with a little bounce. Big moments (activity done, event won, upgrades) stay on screen and are no longer covered by small notes. Messages now show the money you really got, including the bonus from upgrades.

Version 0.28.1 (playtest fixes):
- Phones: the start screen card is a slim strip in landscape and shorter in portrait, and the chosen vehicle is framed above it.
- Phones: the cash total is no longer cut off with dots; it shrinks to fit.
- The backyard house now stands in front of the fence, with a red front door and porch, and its windows are clear of the corners.
- The tuning ramp moved slightly so it no longer runs into the sidewalk, and a floating green arrow above it shows it does something.

Version 0.29.0:
- Get unstuck: if your car is stuck and won't move for a few seconds while you try to drive, a big GET UNSTUCK button appears (or press R). It puts you back on the nearest road.
- The three cars drive differently: the compact is quick and turns tight, the pickup is fastest on a straight and knocks crates flying, and the semi is slow to start but smashes a crate in one big hit and barely notices crashes.
- The backyard flowers are now short, closed tulips in bright colours, easier to see on phones.

Version 0.30.0:
- Behind the scenes: the city is now built from data. Buildings, ramps, trees, rocks and props all record their spot on one shared map, so nothing can be placed on top of anything else. Ramps (including the tuning ramp) can be moved by changing one line, and a new smashable prop is one entry in a list. The city itself looks and plays exactly the same.

Version 0.30.1:
- Street lights now stand only on sidewalks, along every street, with the light hanging out over the road. No more lamps in the middle of the grass.

Version 0.31.0:
- Pillow hills: ten soft, rounded hills on the lawns around the city, like cushions pushed up under the play mat. Drive up and over them.
- The grass is now a true bright green near you. It used to have a misty mint tint because the haze was worked out from the far corners of the map.

Version 0.31.1:
- The semi's camera now sits behind the trailer and higher up, so you can see the whole truck and the road ahead.
- Super Springs (and ramp jumps) now lift the semi's trailer along with the cab, so the whole rig hops together.
- Fixed flickering at the bottom and arm end of the street lights.

Version 0.32.0:
- Four more gold tuning pads, one in each quarter of the city a block in from the corners, so a pad is never far away. All five show on the minimap as gold squares with an up arrow.
- Traffic steers more tightly, so cars run onto the lawns about half as often.
- Removed the old unused game.js and tidied this README (how to play and test are at the top).

Version 0.32.1:
- Behind the scenes: the game asks the graphics chip to do much less busywork each frame (about a quarter of the instructions it sent before), and on 120 Hz screens it draws 60 frames a second instead of 120. Same picture, less battery use and heat. Nothing looks or plays differently.

Version 0.33.0:
- Street lights can be smashed: drive into one and it snaps off at the base for a small $5 reward. They stand still until hit (they don't get pushed around like crates).
- Trees are three to four times bigger, each a slightly different height, and they are solid now: you bump into the trunk instead of driving through.

Version 1.0.0:
- First complete release. No gameplay changes from 0.33.0; the owner judged the game complete and satisfying after playtesting everything.

Version 1.0.1:
- iPhone fix: tapping twice quickly or pinching with two fingers could zoom the whole page in Safari, pushing the controls off the screen so the car seemed frozen. Page zoom and the long-press text menu are now turned off.
- If an older phone drops the 3D graphics to save memory, the game now says so and offers a Reload button instead of freezing.

Version 1.0.2:
- Removed the AUTO / DESKTOP / MOBILE layout button. The game always picks the phone or desktop layout from the device, and any old saved choice is cleared (one phone was stuck on DESKTOP with no touch controls).

Version 1.0.3:
- Fixed "The game could not start" after an update: Safari could mix the new page with old saved copies of the game files. Every file is now fetched fresh whenever the version changes.
- Removed the "Your car is ready" message after pressing Start.
- If something does go wrong, the error screen now shows the first error (the real cause) instead of a later knock-on one.
