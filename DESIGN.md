# DESIGN

Owner of this file: ChatGPT (design). The project owner has final authority over product direction and canon. Engineering may flag conflicts in `agent_comments.md`; do not silently change approved design.

## Product vision

Toy City is a small, colorful, browser-based 3D driving playground for a young child. The player can freely explore a toy city, drive different vehicles, smash playful objects, try optional activities and encounter occasional surprises.

**A toy first and a game second.** The world should feel like die-cast vehicles driving across a molded-plastic playset: glossy toy paint, chunky proportions, colorful modular scenery, forgiving collisions and playful physical responses. It is not a realistic driving simulator or a literal LEGO clone.

## Audience and platforms

- Primary audience: a young child, with a parent often nearby.
- Desktop keyboard and mobile touch are supported.
- The HUD profile is selected automatically from device/input capabilities and viewport size. There is no manual desktop/mobile override.
- The primary device is not formally confirmed; both supported input modes should remain usable.

## Product principles

1. **Toy aesthetic:** chunky shapes, bright saturated colors, glossy plastic and molded playset construction.
2. **Open exploration:** the city is available without loading screens, forced routes or mission gates.
3. **No way to lose:** no game over, lives, penalties or failure states. Ordinary activities have no timer and can be ignored or skipped.
4. **Forgiving controls:** vehicles should be easy to steer and recover; collisions and targets should feel generous.
5. **Immediate feedback:** actions should have clear visual, motion, cash or audio feedback.
6. **Few words:** prefer icons, colors, markers and short labels over reading-heavy instructions.
7. **Short optional loops:** activities should be easy to understand and finish quickly, without time pressure.
8. **Child-safe by default:** no ads, tracking, chat, external links or real-money features.

## Visual identity

- **World:** a city built as a toy playset on a knitted grass mat, surrounded by a backyard with lawn, fence, house, trees, flowers, shrubs and a sandbox.
- **Vehicles and objects:** glossy, brightly colored molded toys with chunky proportions and soft bevels.
- **Ground and roads:** satin/matte play surfaces; the knitted grass texture should read as fabric rather than shiny plastic.
- **Lighting:** clear sunlit and shaded faces, saturated colors and restrained highlights. Simple and advanced lighting modes should preserve the same overall color identity.
- **Interface:** a compact molded-toy dashboard using the approved petrol, teal, ivory, aqua, yellow, coral and green palette. Keep information child-readable and avoid clutter.

## Current play experience

### Free roam and vehicles

- The player chooses a compact car, pickup or semi with trailer on the start screen.
- The vehicles have meaningfully different speed, turning and strength characteristics.
- Twenty-four persistent traffic vehicles (12 compact cars and 12 pickups) move through the city using the connected street grid.
- The city includes ramps, five tuning pads, smashable crates and barrels, smashable street lamps, large solid trees and raised pillow-like lawn hills.
- The player can leave a vehicle, walk around, enter vehicles and recover a stuck vehicle.

### Optional activities

Activities are invitations, not mandatory missions.

- The activity board displays three start pads at a time: one delivery, one smash-target activity and one stunt jump.
- Driving onto a pad starts that activity. Nothing is automatically assigned.
- Only one activity runs at a time. The player can skip it at any time without penalty.
- Deliveries involve collecting and dropping off a package; smash activities require breaking marked props; stunt activities reward a sufficiently long jump from the marked ramp.
- Activities have no countdown or fail state. Completion pays cash once and provides feedback.

### Toybox Events

Occasional, optional events are associated with Dr. BadDude, an overconfident inventor whose experiments create unexpected city-wide situations. Events run alongside free roam and the activity system; they do not cancel an activity or punish the player for ignoring them. At most one event runs at a time, and the draw pool includes a no-event result.

The implemented event set is:

1. **City Under Attack:** smash a giant, lightly pushed toy creature. Three size/health tiers are supported.
2. **Tuning Ray:** drive through a road gate to receive a temporary vehicle effect: Soap Tires, Super Springs, Turbo Overload or Boing Bumpers.
3. **Reward Ring:** drive through a golden ring to receive a permanent random upgrade for the current vehicle.
4. **Treasure:** find and smash a one-hit treasure chest for a special cash reward.
5. **Rival:** collide with a marked traffic vehicle enough times before the event expires.

Events disappear quietly when their time expires. They reuse existing driving, collision, prop, upgrade and reward systems rather than introducing enemy AI or a combat system.

## Progression and rewards

- Cash comes from optional activity payouts and incidental sandbox play such as smashing props, collisions and airtime.
- Cash purchases top-speed, acceleration and impact upgrades at tuning pads.
- The Reward Ring grants a permanent random vehicle upgrade.
- Rewards should be clear and satisfying without making grinding or optimization necessary.
- Cosmetic unlocks remain a parked idea, not a committed feature.

## Interface and controls

- The HUD presents the current vehicle, speed, cash, minimap and relevant activity/event information.
- The minimap is fixed to the world orientation; the player vehicle marker rotates with vehicle heading. Do not use a counter-rotating, heading-up map.
- Activity and event markers should be distinct, legible and useful without filling the map with ordinary world clutter.
- Desktop keyboard controls and mobile touch controls must both remain supported.
- Mobile steering is proportional rather than on/off. Touch controls should have forgiving hit areas and remain clear of essential HUD information.
- The device chooses the desktop or mobile HUD automatically. Do not reintroduce a manual layout selector without owner approval.

## Scope and change policy

- The owner declares the first complete release at v1.0.0 (2026-11-29); v1.0.3 is the current repository release baseline.
- Core gameplay is considered complete. Future work should be driven by observing what the child returns to, ignores, struggles with or asks for.
- Prefer small discoveries or targeted usability fixes over adding new systems. If the city ever feels too quickly explored, consider hidden toys, rare props or a secret ramp before expanding mechanics.
- Run-based gameplay was explicitly shelved because it conflicts with the intended low-stress play experience.
- Procedural/random map generation was dropped; the current authored city should remain stable.
- Architectural changes and new gameplay systems require the project owner's approval.

## Open design follow-ups

- The child's most-used input device is not formally recorded. This does not block the current design because keyboard and touch are both supported.
- Continue real-device keyboard/touch usability checks and address only demonstrated problems.
- Additional backyard scenery and cosmetic rewards are parked; do not implement without a new owner request.

## Decision record

- **2026-11-23:** Initial goals: toy-like aesthetic and open world.
- **2026-11-24:** Approved optional delivery, marked-prop smash and stunt-jump activities; no timers, failure states, penalties or forced participation.
- **2026-11-25:** Approved the molded dashboard direction, fixed world-oriented minimap and invisible swipe-style mobile steering. The map was changed from heading-up after playtesting showed its rotating street grid was disorienting.
- **2026-11-25 to 2026-11-29:** Approved the optional Toybox Events framework and five events, activity start pads, vehicle selection, backyard playset, toy materials, audio, economy tuning, data-driven placement and performance improvements.
- **2026-11-29:** Declared v1.0.0 complete after playtesting all features. Run-based gameplay was shelved; future work should be based on observed play.
- **2026-11-29:** Removed the manual HUD layout override after a device was stuck in desktop mode. Device-based layout selection is authoritative.
- **2026-11-29:** v1.0.3 addressed stale cached scripts after updates, improved first-error reporting and removed the post-start message.
