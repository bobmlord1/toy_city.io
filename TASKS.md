# TASKS

Keep this file concise. One coding task at a time. The project owner has final approval over scope, implementation and release decisions.

## Current baseline

- The first complete release was declared at **v1.0.0 on 2026-11-29** after the owner playtested the feature set.
- The current repository version is **v1.0.3**.
- Core gameplay is complete. Do not add features merely to keep development active; future work should be based on observed play, device testing or a reproducible defect.
- Read `AGENTS.md`, `DESIGN.md` and `ARCHITECTURE.md` before taking work. Claim files in `agent_comments.md` before editing code.

## Open / parked follow-ups

### T-003 Confirm the child's primary input device
Assigned to: project owner.
Status: non-blocking. Keyboard and touch are both supported; device-based HUD selection is automatic. Record the most-used device in `DESIGN.md` only if later playtesting makes that useful.
Why: The information may guide future usability tuning, but it is not required for the current interface.

### T-030 Free-roam discovery and world layout review
Assigned to: project owner / ChatGPT design; Claude only for approved placement changes.
Status: playtest-led, not an active implementation task.
Why: Review whether the authored city remains rewarding to explore without adding constant objective prompts.
Done when: the owner identifies a concrete placement or readability issue during play; only specifically approved adjustments are implemented.

### T-035 HUD motion and transition polish
Assigned to: Claude; project owner reviews.
Status: parked. Reopen only if playtesting identifies a specific clarity or usability problem.
Why: Existing feedback and transitions should remain readable without distracting from driving.
Done when: any owner-approved, targeted transition improvement is verified on desktop and mobile. No HUD redesign or motion-heavy effects.

### T-036 Optional backyard billboard expansion
Assigned to: project owner; Claude for approved implementation.
Status: deferred. The current backyard environment is accepted; do not expand it unless playtesting shows a specific composition problem.
Why: Additional scenery is optional and must improve the playset without adding clutter or performance cost.

### T-037 Input, accessibility and device usability audit
Assigned to: project owner playtests; Claude for approved fixes.
Status: ongoing owner-led verification, not authorization for a broad redesign.
Why: Check keyboard and touch play, mobile touch conflicts, UI scale/readability, audio controls and recovery usability on supported devices.
Done when: critical problems observed on actual devices are documented and fixed with targeted, regression-tested changes.

### T-064 v1.0.3 release verification
Assigned to: project owner.
Status: implemented in v1.0.3; confirm during ordinary play on the affected iPhone/Safari device if that device is available.
Why: The release changes versioned script loading, first-error reporting and the removal of the post-start message.
Done when: the game starts after an update without mixing cached scripts, and the startup/error behavior is correct on the target device.

## Completed implementation history

The following items are complete and should not be treated as outstanding work. Their detailed acceptance criteria and playtest notes remain in the Git history and earlier task records.

- **T-001 / T-002 / T-017–T-019 — Optional activities:** delivery, smash-target and stunt-jump activities; drive-over start pads; three active pads (one of each type); distributed delivery routes; skip without penalty.
- **T-007–T-011 / T-020 / T-028 — Traffic:** connected-grid navigation, 24 persistent vehicles (12 compact cars and 12 pickups), traffic following, varied speeds, turn behavior and building collision recovery.
- **T-012–T-014 / T-063 — HUD and input:** molded dashboard, fixed world-oriented minimap, side-by-side objective/map layout, proportional mobile steering, automatic device layout selection; manual layout override removed.
- **T-015 / T-021 / T-022 / T-039 / T-040 / T-042 / T-045–T-047 — Toybox Events:** shared optional event framework and all five events (City Under Attack, Tuning Ray, Reward Ring, Treasure and Rival); event weighting, test switches, larger creature tiers and tuned ray effects.
- **T-025 / T-016 — Regression and test infrastructure:** gameplay integration checks and repaired smoke-test harness.
- **T-026 — Backyard playset:** lawn, fence, house, trees, flowers, shrubs and sandbox.
- **T-027 / T-032 — Feedback and event presentation:** reward feedback and Dr. BadDude portrait/event presentation.
- **T-029 — Toy-playset materials and lighting:** glossy toy surfaces, rounded-edge highlights and knitted grass mat.
- **T-031 / T-058 — Vehicle feel and camera:** differentiated compact/pickup/semi handling, semi framing and trailer hops.
- **T-033 / T-054 / T-062 — Camera and recovery:** camera comfort, get-unstuck recovery, iPhone Safari zoom handling and graphics-context recovery.
- **T-034 / T-051 — Audio:** sound effects, background music, event music and balanced mix.
- **T-038 — Activity board spacing:** three active pads, one per activity type, distributed around the city.
- **T-043 / T-059 — Tuning pads:** gentle stop assist, dismissible upgrade panel and five distributed upgrade locations.
- **T-044 / T-049 / T-050 — Economy:** progression rebalance, automated economy reporting and per-surface crash reward cooldown.
- **T-048 / T-061 — World props:** distributed crates/barrels, smashable street lamps and larger solid trees.
- **T-055–T-057 — World and rendering:** data-driven placement, roadside lamps, pillow hills and per-pixel haze.
- **T-060 — Renderer performance:** reduced WebGL overhead and a 60 fps cap on high-refresh displays.
- **T-064 — Release loading fix:** versioned asset/script URLs, first-error reporting and removal of the post-start message; shipped in v1.0.3.
- **Release 1.0.0 (2026-11-29):** owner declared the game complete after playtesting all implemented features. Subsequent v1.0.1–v1.0.3 changes addressed iPhone compatibility and update-loading behavior.

## Parked ideas (not authorized)

- Cosmetic rewards such as vehicle colors, stickers or city decorations.
- More backyard scenery or billboards.
- A flying/hover vehicle as a possible late-game capstone.
- ES-module conversion, unless shared global state becomes a demonstrated maintenance problem.
- Procedural/random map generation was explicitly dropped; run-based gameplay was explicitly shelved.

Do not implement parked ideas without a new, explicit owner request.
