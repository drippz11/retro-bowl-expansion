# CURRENT_TASK.md

Last updated: 2027-01-02
Branch: main
Release: 0.20.0

## Current task — V0.20.0 historical college rosters and year-correct Coach Mode draft classes

- Added official school archive seasons for FBS 1998–2008 to `expansion/import-college-official.py` and `expansion/official-college-rosters.json` (30 schools, 293 school-seasons, 29,413 players; cache total 629 school-seasons, 67,206 players). Legacy position and class labels now map to native/pro slots.
- `expansion/coach-roster-preview.js` supports Coach Mode start years 1998–2025 with a 16-complete-team threshold (previously blocked below 2009 and required 100 teams). 1998–2008 covering 16–27 schools per year; 2009–2025 cover 103–378. Other schools keep native defaults and keep the preview labeled partial.
- `expansion/import-historical-exhibition.py` now runs `--start 2025 --end 1998`, builds sourced draft classes and writes `js/historical-draft-cfb/cfb-class-YYYY.json` plus `index.json`. Coverage: 28 years, 4,789 school-seasons, 185,665 upperclassmen; every year has at least 16 schools and 807 players (2002: 28 schools/1,285 players including Rex Grossman; 2004: 27/1,154 including Braylon Edwards; 2025: 411/18,732). Sources: official school archives 1998–2008 and D2, NCAA history 2013–2025 with real class standing, CFBD 2009–2012 with class inferred from first roster appearance where CFBD stores the season year. Ratings/ages are estimates.
- New `expansion/historical-college-draft.js` loads the class for calendar year `startYear + gmlyear - 1`, converts upperclassmen via `RBC27ProLeagueCore.prospect`, flags them `openingRoster`/`historical`, uses stable `histcfb:<uid>:<slug>` refs, dedupes native players by school UID + normalized name, caches failed loads and dispatches `rbu-historical-college-class`. `expansion/patch-historical-college-draft.mjs` wires preload, `collegeClass` merge, board cache invalidation/redraw, `COLLEGE YEAR YYYY CLASS` board title and `YYYY CLASS` header chip into the pro-league script. `expansion/verify-historical-draft-classes.mjs` validates generated output, script injection and the patched pro-league anchor.
- Build: `.github/workflows/pages.yml` copies/tests the new runtime, applies the patch after `patch-historical-nfl.mjs`, changes the importer to `--end 1998`, runs the verifier and the `RBU_GAME_DIR` runtime suite after HTML injection, and bumps `EXPANSION_RELEASE` to `0.20.0`. `.github/workflows/expansion-tests.yml` runs the new runtime suite.
- Local evidence: `historical-college-draft.test.mjs` 6/6 in a simulated patched game tree; `coach-roster-preview.test.mjs` unit 2/2; Python historical/official tests passed; verifier passed on a simulated tree; patched pro-league and runtime passed `node --check`.
- Release: `Build Retro Bowl Expansion` and `Expansion regression tests` passed for commit `8a74ca2` (after bumping release-pinned tests to 0.20.0); live `release.json` shows `release: 0.20.0`, version `8a74ca2f...`, stamp `V0.20.0 · BUILD 8A74CA2F`, live runtime tag `expansion-historical-college-draft.js?v=acbf87b5b8a5`, imported index `?v=894cdc8b21e5`, patched pro-league `?v=aa7e3ae5df24`; live class files returned HTTP 200.
- Live browser automation: picker showed 1998–2025 ROSTER PREVIEW years and 2002's `27 IMPORTS / ... / ROSTER PREVIEW / OTHER SCHOOLS USE DEFAULTS`; starting 2002 set NFL historical start 2002, auto-loaded the class, and the live board showed `DRAFT BOARD` / `2002 CLASS` / `COLLEGE YEAR 2002 CLASS · 260 PROSPECTS` with real 2002 players. Live runtime checks: 1,285 prospects/28 schools for 2002, 1,315/29 for 2003, calendarYear 2003/2004 for seasons 2/3, and a 24-player real 2002 Duke opening roster.
- Not yet verified: full played 2002 Coach Mode season, 2003 board after advancing, save reload, mobile viewport check of board labels, physical-device checks.

## Previous task — 2026-01-02 Project Perfection register and dead-shell cleanup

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
