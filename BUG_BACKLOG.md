# Bug backlog

Updated for the `0.19.0` stadium-builder, memory/layout fix and the 2026-01-02 Project Perfection cleanup. Keep this list honest: mark an item fixed only when a test or live check proves it.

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
- Historical rosters remain incomplete. No season is certified complete; keep preview labels and never invent missing players.

## P3 — Minor / verification gaps

- Tests needing `RBU_GAME_DIR` skip in plain local runs; the build workflow runs them.
- Performance on low-end phones and Chromebooks has not been measured. Memory reductions are verified by code bounds and Node tests, not by a physical-device trace.
- Some expansion dialogs have not been visually compared against native pixel screens on every viewport.
- Missing standalone broadcast packages and remaining roadmap systems are tracked in `MASTER_FEATURE_REGISTRY.md`, `DEVELOPMENT_ROADMAP.md` and `docs/KNOWN-ISSUES.md`.
