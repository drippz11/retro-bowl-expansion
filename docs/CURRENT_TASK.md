# CURRENT_TASK.md

Last updated: 2027-01-01
Branch: main
Release: 0.19.0

## Current task

V0.19.0 Stadium Builder, save/memory cleanup and hub layout fix.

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
- Browser-emulation CSS check on the live 0.18.1 page confirmed the new portrait menu rule removes clipping at 390×844 and 320×568; desktop 1366×768, tablet 768×1024 and landscape 844×390 remain without overlaps or clipping.
- Live 0.19.0 verification is pending deployment. A full played home game with the custom field and dome weather, save reload, and physical-device tests are still open.

### Next steps
1. Deploy 0.19.0 on `main`, verify `release.json`, build stamp, changed script hashes and live browser layout.
2. Play a college and NFL home game on the live build to verify the custom tile and dome weather, then reload the save.
3. Record physical-device results separately from browser emulation.
