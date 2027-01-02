# Testing

This is the current testing entry point. `docs/TESTING.md` holds older audit notes; follow this file and `AGENTS.md` for new work.

## Quick local checks

```bash
node --check expansion/broadcast-presentation.js
node --test expansion/mobile-announcements.test.mjs
node --test expansion/expansion.test.mjs
node --test expansion/community-fixes.test.mjs
node --test expansion/stats-voices.test.mjs
node --test expansion/college-presentation.test.mjs
node --test expansion/broadcast-event-data.test.mjs
```

Focused penalty / HUD / ability suites:

```bash
node --test expansion/penalty-enforcement.test.mjs \
  expansion/tests/hud-layout.test.mjs \
  expansion/tests/ability-system.test.mjs \
  expansion/tests/xfactor-overlay.test.mjs
```

Lineup Lab:

```bash
node --test expansion/lineup-lab.test.mjs
```

Stadium Builder and memory cleanup:

```bash
node --test expansion/stadium-builder.test.mjs expansion/memory.test.mjs
```

Layout / hub regression:

```bash
node --test expansion/feature-hub.test.mjs expansion/coach-dashboard.test.mjs
```

Historical college rosters and Coach Mode draft classes:

```bash
python3 expansion/test-historical-exhibition.py
python3 expansion/test-college-official.py
node --test expansion/historical-college-draft.test.mjs
node --test expansion/coach-roster-preview.test.mjs
# After the build generates js/historical-draft-cfb/:
node expansion/verify-historical-draft-classes.mjs site/retro-bowl-ultimate/game
RBU_GAME_DIR=site/retro-bowl-ultimate/game node --test expansion/historical-college-draft.test.mjs
```

Tests that need the built game directory skip unless `RBU_GAME_DIR` points to a built `site/retro-bowl-ultimate/game`. The official `Build Retro Bowl Expansion` workflow runs the full patch/build chain and syntax checks; `Expansion regression tests` runs the Node and Python suites.

## Release verification

1. Push the intended changes to `main` and wait for `Build Retro Bowl Expansion` to finish successfully.
2. Confirm the deploy job succeeded and `https://drippz11.github.io/retro-bowl-expansion/release.json` matches the new commit SHA and release version.
3. Fetch the live game `index.html`; confirm the build stamp and changed script content hashes (`?v=...`).
4. When possible, open the live game in a browser and verify the changed path plus core events: touchdown, incomplete, interception, out of bounds, field goal, extra point, pause/resume, save reload.
5. Record browser/emulator evidence separately from physical-device evidence.

## Browser and mobile checks

Use desktop, 844×390 landscape phone and 390×844 portrait at minimum. Check touch input, safe areas, no overlaps and no horizontal overflow. Browser emulation is not a physical-device test.

## Latest batch evidence

### 2026-01-02 — V0.22.0 live officiating for CPU offense plays, including grounding

- Pre-deploy local checks: `node --test expansion/penalty-enforcement.test.mjs` passed 59 tests and skipped 1 (60 tests, 0 fail), including CPU offense OPI/illegal-forward-pass/ineligible-downfield live flags and human-defense decisions, human-defense DPI/roughing-the-passer on a CPU possession (challenge-only; CPU accepts), human-defense holding against CPU offense, and the existing team-opposite decision matrix; `node --test expansion/rules-realism.test.mjs expansion/gameplay-integration.test.mjs` passed 28 tests and skipped 1 (29 tests, 0 fail), including CPU offense grounding accept/decline, fourth-down turnover on downs on both `human_team` sides, the painted `#rbe-live-flag` assertion, and human-offense grounding auto-enforcement; changed sources passed `node --check`.
- Root fixes: grounding now goes through `registerEvent` and the shared dead-ball decision block; a CPU offense grounding flag paints alongside the human defense decision card (kept for 1.1 seconds or until resolution); human offense grounding auto-enforces and keeps its flag through the penalty card.
- Audit: one independent audit identified synchronous grounding-flag removal and missing CPU-possession defensive-foul coverage; both were fixed and rechecked.
- Deployment: `Build Retro Bowl Expansion` and `Expansion regression tests` passed for code commit `d10ec7e` (`d10ec7e894a6ca0d933febec59f04cfdb160a080`). Live `release.json` reports release `0.22.0` and version `d10ec7e894a6ca0d933febec59f04cfdb160a080`; live stamp `V0.22.0 · BUILD D10EC7E8`; tag `expansion-penalty-system.js?v=30883e085378`; root page carries V0.22.0 notes.
- Live browser automation (432×693): deployed engine loaded with status `pre-snap-connected`, NFL real rate 12.7, 30 live rules and the new engine content. A scripted CPU offense grounding through the real engine/DOM (mock controller, roster and ball — not a native play) showed `#rbe-live-flag` alongside the decision prompt ("FLAG ON THE PLAY / Against your opponent. Intentional grounding, offense. 10-yard penalty. Loss of down"); ACCEPT PENALTY enforced from -25 to -35, 3rd and 20, retained CPU possession, reformed once and recorded an accepted non-automatic penalty.
- Remaining: real native CPU offense play, full-game penalty count, mobile viewports (no layout change) and physical-device checks.

### 2026-01-02 — V0.21.0 realistic, evidence-based penalties

- Pre-deploy local checks: `node --test expansion/penalty-enforcement.test.mjs` passed 57 tests and skipped 1 (0 fail), including real-rate comparison (`realRates('nfl'|'ncaa')`), calendar-year auto era, legal motion/shift no-call, clean blocking/tackle/coverage no-call, clean special teams with zero random calls, default-frequency special-teams probability bounds with nonzero draws, NCAA/high-school downfield defensive holding, latched pre-snap misses staying false start/neutral-zone infraction, clean return evidence ignoring distant receivers, and a real-rate ordering check in `gameplay-integration.test.mjs`; `node --test expansion/gameplay-integration.test.mjs expansion/rules-realism.test.mjs` passed 26 tests and skipped 1 (0 fail); changed modules passed `node --check`.
- Root fixes: pre-snap flags require real alignment/movement, latch the violation across missed draws and pass through the frequency gate; live flags require observable contact/restriction/beaten-block/late-contact evidence; `resolveSpecialTeams` returns `handled:false, rolled:false, reason:'no-evidence'` and consumes no random number without kicker contact or a beaten return blocker, and uses the shared weighted chance when evidence exists; NCAA/HS downfield restriction falls back to defensive holding; `currentYear` uses the real calendar year instead of the season index.
- Deployment: `Build Retro Bowl Expansion` and `Expansion regression tests` passed for final code commit `b8372203`; earlier code commit `611c7922` also passed both (`4bc349b` failed the build only on the outdated 0.20.0 version guard in `expansion/tests/long-game.test.mjs`, fixed in `611c792`). Live `release.json` matched `b837220308f7556b06f0e1976a329dda76e33bc8`, release `0.21.0`; game stamp `V0.21.0 · BUILD B8372203`; live tags `expansion-penalty-system.js?v=0cc6726eabb5`, `expansion-intelligent-penalties.js?v=4fe4dcc50783`; root page carried V0.21.0 notes.
- Live browser automation (432×693): on build `611C7922` the live engine reported real rates 12.7 NFL / 11.91 NCAA, 9 pre-snap and 30 live rules, default frequency 15 and auto era; Georgia vs Georgia Tech exhibition reached a settled native pre-snap (own 31, Q1 1:56, line x=680; OL d=-10, WR/TE d=-20/-10, DL d=20, DB/LB 26–210) and ran 3.5 seconds of live ticks with no penalty history and no pending flag. On final build `B8372203`, reloading the live game confirmed real rates 12.7/11.91, 9/30 rules, default frequency 15, delay-of-game risk 0.65, false-start risk 2.40 and the updated penalty-system content. The frozen defensive snap did not advance on automated clicks, so a full live play, live special-teams contact evidence and a full-game penalty count are unverified. Not yet verified: mobile viewports (no layout change) and physical devices.

### 2026-01-02 — V0.20.0 historical college rosters and year-correct Coach Mode draft classes

- Pre-deploy local checks: `node --test expansion/historical-college-draft.test.mjs` in a simulated patched game tree passed 6/6 (class-year math, sourced-data cleanup, dedupe, loader caching/error handling, all 28 generated classes, patched pro-league anchors and script injection); plain `node --test expansion/coach-roster-preview.test.mjs` unit checks passed 2/2 (native integration tests skip without `RBU_GAME_DIR`); `python3 expansion/test-historical-exhibition.py` (91 school matching checks plus draft collector and cache checks) and `python3 expansion/test-college-official.py` (629 school-seasons) passed.
- Generated data check: `node expansion/verify-historical-draft-classes.mjs` verified 28 classes (1998–2025), 4,789 school-seasons and 185,665 upperclassmen; every year has at least 260 players and at least 16 schools, every source is HTTPS, and 2002 Florida QB Rex Grossman and 2004 Michigan WR Braylon Edwards are present. 2002 has 28 schools and 1,285 players; 1998 has 20 schools and 807 players.
- Patch check: `node expansion/patch-historical-college-draft.mjs` applied to a local upstream copy after `patch-historical-nfl.mjs`; the patched pro-league file and runtime module passed `node --check`.
- Deployment: `Build Retro Bowl Expansion` and `Expansion regression tests` passed for final code commit `bec0f62` (initial 0.20.0 commit `8a74ca2` also passed both); the verified code build is `BEC0F629` (`release.json` version `bec0f629...`, release `0.20.0`), with live content-addressed tags `expansion-historical-college-draft.js?v=84aaa0f5c6c0`, coach preview `?v=8f72c0068f50`, imported roster index `?v=894cdc8b21e5`, patched pro-league `p832948bb...js?v=37faf47b42ea`; later docs-only commits keep the same script tags. Live `historical-draft-cfb/index.json` and `cfb-class-2002.json` returned HTTP 200 (2002: 28 schools/1,285 players including Florida QB Rex Grossman).
- Live browser automation (final deployed build): Coach Mode year picker listed 1998–2025 ROSTER PREVIEW options; selecting 2002 showed `27 IMPORTS / ... / ROSTER PREVIEW / OTHER SCHOOLS USE DEFAULTS`; starting a 2002 dynasty set NFL state year 1 with `rbHistoricalStartYear=2002`, auto-loaded the 2002 class (`status: ready`) and `RBC27ProLeague.board()` rendered `DRAFT BOARD`, chip `2002 CLASS`, `COLLEGE YEAR 2002 CLASS · 260 PROSPECTS`, footer `SOURCED ROSTERS · ESTIMATED RATINGS · PARTIAL COVERAGE`, and a position-balanced board (DL 40, OL 40, WR 36, DB 30, OLB 24, RB 24, QB 20, TE 18, S 14, MLB 10, K 2, P 2) with real players (Matt McChesney/Colorado, Avon Cobourne/RB, Chris Kelsay/Nebraska, Earnest Graham/RB). Live runtime checks returned 1,285 prospects for 2002, 1,315 for 2003, 28/29 schools, calendarYear 2003 for season 2 and 2004 for season 3, and a 24-player real 2002 Duke opening roster (Chris Dapolito, Reggie Love). This was automated browser evidence; no full season, save reload or physical-device test was played.

### 2026-01-02 — Project Perfection register and dead-shell cleanup

- `node tools/check-project-perfection.mjs`: 35 phases checked, 34 `In progress`, 1 `Implemented`; canonical phase titles and summary counts match.
- `node tools/check-expansion-runtime.mjs`: 141 top-level expansion JS files scanned; 4 data-only modules, 0 unreferenced shells. A temporary probe shell was correctly rejected with exit code 1, then removed.
- Removed 43 top-level `Data only; no engine mutation` shell files with zero runtime, test, tool, style or host references (1,445 lines, 210,710 bytes). Removed 86 `pages.yml` check and copy lines and 43 injected script tags. Removed unreferenced root duplicate `logos (2).js`.
- `node --check` passed on all 141 remaining top-level expansion JS files and both tools.
- Python `expansion/test-cfb-century.py` passed. The Century ZIP re-import still yields 68,313 rows, 68,312 unique games, 101 seasons and 12 SEC schools in 2009 without Texas or Oklahoma.
- Focused Node suites passed: 61 tests, 61 passed, 0 failed (`cfb-century`, `feature-hub`, `memory`, `tests/long-game`, `practice-settings`, `save-management`, `uploads-integration`, `community-update`, `community-fixes`).
- Workflow YAML was not parsed locally (PyYAML and Ruby YAML were unavailable). The official workflows are the check for the edited `pages.yml` and `expansion-tests.yml`.
- **Cleanup deployment (code commit `ffd67f9`, build `FFD67F97`):** both `Build Retro Bowl Expansion` and `Expansion regression tests` passed after rebasing over the newer GameDay and commentary commits. `release.json` reported `release: 0.19.0` and version `ffd67f979f49ba83247dde158760cc606c326c8f`; the game stamp showed `V0.19.0 · BUILD FFD67F97`. Live HTML had 135 hashed expansion script tags and no removed shell URLs. A live 390×844 browser load found the hub and STADIUM BUILDER card, removed globals undefined, and no page errors; the optional native `html5game/rb_save_1.json` probe returned 404. The follow-up commit for this evidence changes documentation only.

- **V0.19.0 Node tests:** focused suites `stadium-builder`, `memory`, `feature-hub`, `coach-dashboard`, `lineup-lab`, `world-view`, `nfl-franchise`, `startup-polling`, `uploads-integration`, `coaching-staff`, `recruiting-central` — 80 tests, 79 passed, 1 skipped (`RBU_GAME_DIR` is not set locally).
- **V0.19.0 syntax:** `node --check` passed on all changed modules and patch scripts. A temp-tree run of `patch-league-art.mjs` applied the new field anchors and the patched native script passed `node --check`.
- **V0.19.0 browser emulation:** injected the new portrait menu CSS into the live 0.18.1 page; at 390×844, 320×568, 768×1024, 844×390 and 1366×768 there were no menu overlaps or clipping. This was a pre-deploy style check, not a physical-device test.
- **V0.19.0 deployment:** code commit `ba42ae6` deployed as build `BA42AE6F`; both workflows passed. Live `release.json` showed `release: 0.19.0` and the expected commit; index stamp `V0.19.0 · BUILD BA42AE6F`; changed script hashes and the patched live field switcher confirmed.
- **V0.19.0 live browser:** at 390×844, 320×568, 768×1024, 844×390 and 1366×768 the menu had no overlaps or clipping; native `RBC27Stadium` keys preserved; old polling button absent; builder opened in a synthetic Coach Mode state at 390×844 and 844×390 with no control overlap and scrollable actions; cost changed 0→50 CC; preview painted pixels; synthetic mock save charged 56 CC and `collegeTile` returned a painted 1300×237 canvas. This did not play a match or change a real save.
- **V0.19.0 pending:** real played college/NFL home game with native field upload and dome weather, real save reload, Coach header on a real save, and physical-device checks.
- **V0.18.1 evidence (historical):** live browser Simple/Low Lag check passed at 390×844 and 844×390 with a synthetic controller; no full played touchdown drive or physical-device test.

- **Node tests:** `node --test expansion/mobile-announcements.test.mjs expansion/expansion.test.mjs expansion/community-fixes.test.mjs` — 92 tests, 91 pass, 1 failure found and fixed in the new test helper, then the new 3-test suite passed 3/3.
- **Syntax:** `node --check expansion/broadcast-presentation.js` and `node --check expansion/broadcast-settings.js` passed.
- **Deployment:** `Build Retro Bowl Expansion` and `Expansion regression tests` passed for commit `2406b18`; live `release.json` shows release `0.18.1` and build `2406B180`.
- **Browser/live:** verified the deployed `0.18.1` page in a browser at 390×844 and 844×390 using a synthetic Simple-scorebug controller. `nativeAnnouncement` returned true, the replacement stayed visible after a 450 ms polling delay, graphics-off hid the layer, and Low Lag showed a 312 px / 420 px compact strap with no horizontal overflow. This was not a full played touchdown drive.
- **Physical devices:** not tested in this batch. Treat phone/tablet/Chromebook behavior as unverified.
