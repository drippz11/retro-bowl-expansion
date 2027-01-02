# CURRENT_TASK.md

Last updated: 2027-01-02
Branch: main
Release: 0.19.0

## Current task — 2026-01-02 Project Perfection register and dead-shell cleanup

- Created `PROJECT_PERFECTION_STATUS.md`, the persistent 35-phase checklist for the Project Perfection master request. 34 phases are `In progress`; Phase 33 (execution protocol) is `Implemented`. No phase is certified complete.
- Audited the uploaded files. `century-of-college-football-main.zip` (MIT, SHA-256 `56049185…`) has 68,313 rows and 68,312 unique observed matchups across 101 seasons (1924–2024), with only timestamp, teams and conferences. It has no scores or rosters and cannot certify a complete season. It was already integrated through `import-cfb-century.py` and the lazy `COLLEGE FOOTBALL HISTORY` archive panel. `logos (2).js` was an unreferenced duplicate of the old logo loader and was removed; `expansion/logos.js` and `logos/` remain.
- Removed 43 unreferenced `Data only; no engine mutation` shells (1,445 lines, 210,710 bytes) from `expansion/`, 86 check and copy lines from `.github/workflows/pages.yml`, and 43 injected script tags. Added `tools/check-expansion-runtime.mjs` to block new unreferenced data-only shells and wired it with `tools/check-project-perfection.mjs` into `.github/workflows/expansion-tests.yml`.
- Updated `PROJECT_PERFECTION.md`, `MASTER_FEATURE_REGISTRY.md`, `TESTING.md`, `BUG_BACKLOG.md` and `FEATURE_MATRIX.md` to stop citing shells as working modules.
- Local checks: checklist guard (35 phases checked), runtime guard (141 JS files scanned, 0 unreferenced shells; negative probe rejected), syntax check on 141 modules and both tools, Python Century test, and 61 focused Node tests all passed. Workflow YAML parsing was unavailable locally; the official workflow runs are the check.
- Live verification of the final commit is recorded in the final report and `PROJECT_PERFECTION_STATUS.md` baseline. Still open: full played-game checks, larger zero-caller module review, and physical-device tests.

## Previous task — V0.19.0 Stadium Builder, save/memory cleanup and hub layout fix

### What changed
- `expansion/expansion-stadium-creator.js` is now the real Stadium Builder (`RBC27StadiumBuilder`, with `RBUStadiumCreator` kept as an alias). It saves per team in `RBC27.saveFields` (`rb_stadium_builder_v1`), charges the real college coaching credits or NFL office credits, charges only the increase over the stadium's already-paid amount, and never refunds downgrades.
- Fields: name, quality tier, natural grass or artificial turf, end-zone text (primary and optional second), end-zone color, crowd level, open-air or dome. Pricing is 0/6/14/24/36 CC by tier, +4 turf, +3 packed crowd, +6 sold-out crowd, +10 dome.
- Field integration is in `expansion/patch-league-art.mjs` on the real field switcher (`pa2d6b...js`). College home fields use `collegeTile(homeUid, atlas)` and NFL home fields use `proTile(venue, baseTile)`. `uploadAtlas` now supports `forceBase` so a custom tile keeps the correct home atlas base. The field signature includes the stadium config key so edits refresh the field.
- Dome integration wraps `RBC27StadiumRoofs.forMatch`; dome returns `roof: 'fixed'` for the user's home game and open-air overrides a native dome.
- `expansion/stadium.js` no longer overwrites native `RBC27Stadium` and no longer runs its old 500 ms polling button loop. It exposes `RBC27MyStadium` as a compatibility alias.
- `expansion/coach-dashboard.js` adds the STADIUM tool to college and NFL dashboards, shows custom stadium names in Studio schedules, and hardens the header grid with zero-min tracks and ellipsis. `expansion/feature-hub.js` adds the STADIUM BUILDER card and fits the main menu to portrait viewports.
- Memory/save work: Lineup Lab keeps the 8 newest college team labs and removes the stale localStorage duplicate after save-field load; World View and NFL franchise setup write through `saveFields.writeNow` and remove stale device copies; club badge canvases are capped at 384 px (160 px weak devices/Perf Mode); stadium tile caches are bounded to 4 (1 on weak devices) and cleared on hide/pagehide; `RBUPerf.memory` clears probe keys and registered caches.

### Verification
- Focused Node tests (79 pass, 1 skipped for missing `RBU_GAME_DIR`): `stadium-builder`, `memory`, `feature-hub`, `coach-dashboard`, `lineup-lab`, `world-view`, `nfl-franchise`, `startup-polling`, `uploads-integration`, `coaching-staff`, `recruiting-central`.
- Live deployment passed for code commit `ba42ae6` (build `BA42AE6F`): `release.json` showed `release: 0.19.0`, the index stamp showed `V0.19.0 · BUILD BA42AE6F`, the live field switcher contained the custom tile hooks, and the old stadium polling path was gone.
- Live browser checks at 390×844, 320×568, 768×1024, 844×390 and 1366×768 showed no main-menu overlap or clipping. Native `RBC27Stadium` keys (`open, get, set, name, cancelOnline`) were intact.
- Synthetic Coach Mode browser check: opened the builder at 390×844 and 844×390, no control overlap, dialog fit viewport width with scrollable actions, cost updated 0→50 CC for elite + artificial turf + dome, preview painted pixels, synthetic save charged 56 CC from a mock 100 CC wallet, and `collegeTile` returned a painted 1300×237 canvas. This was not a played match or real save.
- Still open: a full played college/NFL home game with real field upload and dome weather, real save reload, and physical-device checks. No physical memory/FPS measurement was made.

### Next steps
1. Play a college and NFL home game on the live build to verify the custom tile, native field upload and dome weather, then reload the save.
2. Add automated browser smoke coverage for the builder dialog and hub layout.
3. Record physical-device results separately from browser emulation.
