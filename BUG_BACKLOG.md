# Bug backlog

Updated for the `0.20.0` historical college rosters and Coach Mode draft classes (building on the `0.19.0` stadium-builder, memory/layout fix and the 2026-01-02 Project Perfection cleanup). Keep this list honest: mark an item fixed only when a test or live check proves it.

## V0.20.0 — historical college rosters and draft classes (local checks passed; live playthrough pending)

- **Coach Mode start years before 2009 had no historical opening rosters.** `coach-roster-preview.js` hardcoded a 2009 floor and required 100 teams with historical lineups. It now supports 1998–2025 with a 16-complete-team threshold; official school archives add FBS 1998–2008 (293 school-seasons). 1998–2008 opening previews cover 16–27 schools per year; other schools keep native defaults and remain labeled partial.
- **Draft boards used generated players instead of that year's real college class.** Added `js/historical-draft-cfb/cfb-class-YYYY.json` for all 28 years 1998–2025 (185,665 upperclassmen, minimum 807 players) and `expansion/historical-college-draft.js`, wired by `expansion/patch-historical-college-draft.mjs` into the pro-league `collegeClass` path. The calendar class year is `startYear + gmlyear - 1`; historical prospects sort ahead of generated fillers, stable `histcfb:<uid>:<slug>` refs prevent repeat drafting, and native duplicates by school UID + normalized name are removed. Board title and chip show the calendar year (for example 2002 CLASS). Preload runs on creation, weekly advance, draft readiness and board open; a ready event clears the board cache and redraws.
- **Early CFBD files lack class labels.** Many early CFBD rows put the season year in `year`; draft classes 2009–2012 now infer class from first fetched roster appearance and use explicit labels when present. 2013–2025 use NCAA history class standing; 1998–2008 use official school class labels. This is still partial coverage (for example, a first-year FBS transfer such as Cam Newton in 2010 is not included).
- **Local evidence:** Node `historical-college-draft.test.mjs` 6/6 in a simulated patched game tree; `coach-roster-preview.test.mjs` unit 2/2; Python `test-historical-exhibition.py` and `test-college-official.py` passed; `verify-historical-draft-classes.mjs` verified all 28 classes and 2002/2004 real players; patch script and changed modules passed `node --check`.
- **Live evidence (0.20.0, final build `BEC0F629`):** both workflows passed for final code commit `bec0f62` (initial `8a74ca2` also passed); `release.json`/stamp matched; live `historical-college-draft.js` and patched pro-league script loaded; Coach Mode picker listed 1998–2025 preview years; starting 2002 set NFL historical start 2002 and auto-loaded the class; live NFL board showed `2002 CLASS`, `COLLEGE YEAR 2002 CLASS · 260 PROSPECTS`, footer `SOURCED ROSTERS · ESTIMATED RATINGS · PARTIAL COVERAGE`, and a position-balanced 260-player board (DL 40, OL 40, WR 36, DB 30, OLB 24, RB 24, QB 20, TE 18, S 14, MLB 10, K 2, P 2) with real 2002 players. Automated browser check only; full played 2002 season, 2003 board after advance, save reload and physical devices remain unverified.

## Fixed in this batch — Project Perfection register and dead-shell cleanup (2026-01-02)

- **Unreferenced local-only feature shells loaded into the game.** 43 top-level `expansion/*.js` files with the `Data only; no engine mutation` header had zero callers in runtime code, tests, tools, styles or `host.html`, yet `.github/workflows/pages.yml` checked, copied and script-tagged every one. Removed all 43 files (1,445 lines, 210,710 bytes), 86 workflow lines and 43 script tags. A new `tools/check-expansion-runtime.mjs` guard rejects any new unreferenced data-only shell; a temporary probe proved the guard fails when it should. `expansion/` now has 141 top-level JS sources. These shells had no working feature behind them; none is cited as connected now.
- **Duplicate logo loader source.** Removed the unreferenced root file `logos (2).js`. The active loader is `expansion/logos.js`, and all packaged art in `logos/` remains. Dependency check found no references.
- **Stale "Project Perfection" completion docs.** Added `PROJECT_PERFECTION_STATUS.md` with all 35 phases, honest statuses, upload audit and next slices; linked it from `AGENTS.md` and `PROJECT_PERFECTION.md`; corrected stale Customization and Stadium Builder lines that contradicted the real code.
- **Cleanup deployment:** code commit `ffd67f9` deployed as build `FFD67F97`; both workflows passed, live `release.json` matched, removed shell URLs were absent and the live hub opened at 390×844 with no page errors.
- **Larger zero-caller modules remain open.** `finances-facilities.js`, `team-identities.js`, `nfl-draft-war-room.js`, `offseason-calendar.js`, `long-term-simulation.js`, `player-development.js`, `player-creation.js`, `expansion-film-room.js`, `expansion-box-score.js`, `expansion-analytics-center.js` and similar files are still copied and loaded without runtime callers or tests. They are not counted as connected features. Do not describe them as complete until they are wired with tests or removed after a dependency review.

## Fixed in earlier batches

- **Hub buttons overlapping the title / clipped on portrait phones.** The 480 px main menu overflowed 390×844 and 320×568 viewports. `feature-hub.js` now fits `#rbe-main` to the visible 16:9 area in portrait, and `coach-dashboard.js` uses zero-min header columns with ellipsis so buttons cannot overlap the title. Browser-emulation CSS check on 0.18.1 and live 0.19.0 browser checks at 390×844, 320×568, 768×1024, 844×390 and 1366×768 passed with no menu overlap or clipping.
- **Old saves carrying stale duplicate and unused expansion data.** Lineup Lab now trims to 8 newest college team labs and removes its stale localStorage duplicate after save-field load; Stadium Builder trims to 64 valid team records; World View and NFL franchise setup write through `saveFields.writeNow` and remove stale localStorage duplicates. Focused Node tests verify compaction and write-through.
- **Weak-device memory and startup polling.** `expansion/stadium.js` no longer runs a 500 ms `setInterval`; club badge canvases are capped at 384 px (160 weak devices/Perf Mode); badge URL cache and stadium tile cache are bounded/clearable; `RBUPerf.memory` releases caches and probe keys on hide. No physical-device FPS or memory measurement was made.
- **Native stadium picker overwritten.** `expansion/stadium.js` no longer assigns `window.RBC27Stadium`; native exhibition venue selection is restored.
- **Stadium Builder was a disconnected localStorage stub.** Replaced with the save-backed `RBC27StadiumBuilder`, connected to Coach Mode wallets, the real field switcher and dome roof lookup. Unit/source tests pass; live played-game verification pending.

- **Old oversized native result announcements returning on mobile / Simple scorebug mode.** Root causes:
  1. The native `s_create_match_message` banner was hidden only when `RBUBroadcastPresentation.nativeAnnouncement()` returned true. That function read `RBCScorebug.inspect().game`, which is `null` in Simple scorebug mode, so it returned false and the old `TOUCHDOWN!!!` / `INCOMPLETE` / `OUT OF BOUNDS` banner appeared.
  2. Turning scoring graphics off or switching on Low Lag set `RBUBroadcastPresentation.setEnabled(false)`, which also let the old native banner return instead of keeping it suppressed.
  3. The polling tick hid the replacement layer when `inspect().game` was null, so even a successful fallback could disappear within 150 ms.
  - Fix: `expansion/broadcast-presentation.js` now builds a read-only game snapshot from the native controller when the scorebug snapshot is missing, uses that fallback in the tick, keeps the native result hidden when graphics are off, and shows a compact non-animated strap in Low Lag. `expansion/broadcast-settings.js` now keeps presentation enabled under Low Lag and passes a separate Low Lag flag. `expansion/touchdown-presentation.js`, an unused disconnected old `TOUCHDOWN!` overlay, was removed.
  - Regression tests: `expansion/mobile-announcements.test.mjs` (3 tests) plus updated assertions in `expansion/expansion.test.mjs` and `expansion/community-fixes.test.mjs`.
  - Deployment: `0.18.1` live at build `2406B180`; focused Node suites passed (125 tests) and the live browser Simple/Low Lag/off check passed with no console errors.
- **Obsolete disconnected overlay file.** `expansion/touchdown-presentation.js` was never loaded by the build and contained the old full-screen `TOUCHDOWN!` / `OPPONENT TOUCHDOWN` overlay; removed.

## P1 — Active priorities

- **Physical-device parity is unverified.** The latest builds have emulator/browser checks only for selected flows. A real iPhone Safari/Chrome, Android, tablet and Chromebook checklist is still required. See `MOBILE_PARITY.md`.
- **Automated browser/device regression workflow is not complete.** Node tests cover logic and source patches. Add Playwright/WebKit/Chromium/Firefox smoke tests for live page load, mobile viewport, touch, save/load, core gameplay events and the result-message regression.
- **Live 0.19.0 check is partially done.** Build `BA42AE6F` loaded with `release.json` release `0.19.0`; live browser checks verified the portrait menu layout, preserved native `RBC27Stadium`, absence of the old polling button, builder API, dialog layout at 390×844/844×390, cost updates, painted preview, synthetic save charging and a painted tile canvas. A real played college/NFL home game, native field upload, dome weather, real save reload and physical-device checks remain required.

## P2 — Moderate

- Browser speech support still limits spoken commentary when no speech synthesis voice exists. Event feed recording still works.
- X-Factor overlay and live penalties still need a full native browser checklist across desktop and mobile layouts.
- Full broadcast package coverage (every network, historical era and Historic Moment), commentary timing and audio initialization still need live checks.
- No full franchise/career/historical-season playthrough was completed in this batch.
- Historical rosters remain incomplete. Opening previews cover 16–27 schools per year for 1998–2008 and 103–378 for 2009–2025; other schools use native defaults. Draft classes are sourced upperclassmen from 20–411 schools per year, with 2009–2012 class years inferred from roster appearance and ratings/ages estimated. No season is certified complete.
- V0.20.0 live draft board verified on final build `BEC0F629` for a 2002 start (`COLLEGE YEAR 2002 CLASS · 260 PROSPECTS`, `2002 CLASS`, balanced position mix and provenance footer); a full played season, the 2003 board after advancing, save reload and physical-device checks remain pending.

## P3 — Minor / verification gaps

- Tests needing `RBU_GAME_DIR` skip in plain local runs; the build workflow runs them.
- Performance on low-end phones and Chromebooks has not been measured. Memory reductions are verified by code bounds and Node tests, not by a physical-device trace.
- Some expansion dialogs have not been visually compared against native pixel screens on every viewport.
- Missing standalone broadcast packages and remaining roadmap systems are tracked in `MASTER_FEATURE_REGISTRY.md`, `DEVELOPMENT_ROADMAP.md` and `docs/KNOWN-ISSUES.md`.
