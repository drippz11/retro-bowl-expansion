# Project Perfection — Status Checklist

Updated: 2026-01-02

This is the persistent implementation checklist for the **Project Perfection** master request. It is a status register, not a release note and not a completion certificate. A phase stays `In progress` until its acceptance evidence exists on the live build and supported devices.

Baseline inspected for this checklist:

- Branch: `main`
- Baseline commit: `c8f72da80594a8466ea5582d6b55951020146e89`
- Live release at baseline: `0.19.0`, build `C8F72DA8` (checked in `release.json` and the live game stamp)
- Workflows at baseline: `Build Retro Bowl Expansion` and `Expansion regression tests` passed for `c8f72da`
- Cleanup code commit: `ffd67f979f49ba83247dde158760cc606c326c8f`; both workflows passed. Live build `FFD67F97`; `release.json` matched on 2026-01-02. Live HTML had 135 hashed expansion script tags and no removed shell URLs. Live browser at 390×844 loaded the hub, opened Explore Features → TEAM with OPEN STADIUM BUILDER, found removed globals undefined, and had no page errors. The only failed request was the optional native `html5game/rb_save_1.json` probe (404). A docs-only follow-up commit records this evidence.
- V0.20.0 historical college rosters and draft classes (pre-deploy local evidence): official school archives now cover FBS 1998–2008 (30 schools, 293 school-seasons, 29,413 players; cache total 629 school-seasons, 67,206 players); 1998–2008 Coach Mode opening previews have 16–27 complete schools per year and 2009–2025 have 103–378. Generated draft classes cover all 28 years 1998–2025 with 4,789 school-seasons and 185,665 upperclassmen (2002: 28 schools/1,285 players; 2004: 27/1,154; 2025: 411/18,732; minimum 1998: 20/807). New runtime overlay `expansion/historical-college-draft.js` and `expansion/patch-historical-college-draft.mjs` merge sourced upperclassmen into the pro-league board by calendar class year, use a position-balanced 260-player board, label the board/chip and provenance footer, dedupe native players and cache failed loads. Local `historical-college-draft.test.mjs` passed 6/6 in a simulated patched game tree, `coach-roster-preview.test.mjs` unit checks passed 2/2, Python historical/official tests passed, and `verify-historical-draft-classes.mjs` verified all classes. No season is certified complete; 2009–2012 class years are appearance-inferred. Deployment verified: final code commit `bec0f62` (initial 0.20.0 commit `8a74ca2` also passed both workflows) deployed as build `BEC0F629`; live `release.json` reports `0.20.0`, index stamp `V0.20.0 · BUILD BEC0F629`, and the live runtime/pro-league script tags contain the overlay and board footer. Live browser automation on the final build: Coach Mode picker offered 1998–2025 ROSTER PREVIEW years (2002 showed 27 imports and the partial-preview label); starting a 2002 dynasty set pro-league state historical start 2002 and preloaded the 2002 class; `RBC27ProLeague.board()` rendered `DRAFT BOARD` / chip `2002 CLASS` / `COLLEGE YEAR 2002 CLASS · 260 PROSPECTS` / footer `SOURCED ROSTERS · ESTIMATED RATINGS · PARTIAL COVERAGE` with a position-balanced 260-player board (DL 40, OL 40, WR 36, DB 30, OLB 24, RB 24, QB 20, TE 18, S 14, MLB 10, K 2, P 2) and real 2002 players; runtime checks returned 1,285 prospects for 2002, 1,315 for 2003, calendar years 2003/2004 for seasons 2/3 and a 24-player real 2002 Duke opening roster. This was not a played season, save reload or physical-device test.
- No phase below is certified complete. Physical-device acceptance is still missing.

Allowed status values: `Not started`, `In progress`, `Implemented`, `Tested`, `Deployed`, `Blocked`.

## Status summary

- In progress: 34
- Implemented: 1
- Tested: 0
- Deployed: 0
- Not started: 0
- Blocked: 0

`Implemented` means the named protocol deliverable exists. It does not mean the whole phase scope is finished.

## Uploaded file audit

### `century-of-college-football-main.zip`

- SHA-256: `56049185254405e04ce4fd2690de9fb2dc9d68a677491ed32229a405b5b0a521`
- License: MIT, Copyright (c) 2024 JacobH140. README cites Hume and Balzano, *A Spectral Framework for Tracking Communities in Evolving Networks* (2024).
- Raw CSV: 3,485,791 bytes, 68,313 rows. Columns are only `timestamp`, `Team1`, `Team2`, `Conf1`, `Conf2`.
- Coverage: 101 seasons (1924–2024), 68,312 unique rows after exact-duplicate removal. One row is an exact duplicate. 9,641 rows have at least one blank conference value.
- What it does **not** contain: scores, wins and losses, standings, rankings, rosters, players, coaches, champions, bowl results or play-by-play.
- Existing integration: `expansion/import-cfb-century.py` validates the source license and columns, builds `expansion-cfb-century-index.js` plus one JSON file per season, and keeps schedules on demand. `expansion/cfb-century.js` opens the **COLLEGE FOOTBALL HISTORY** archive panel from Explore Features → HISTORY. Season files load only when the user opens matchups. `expansion/dynasty-rules.js` uses observed conference membership for safe realignment plans.
- Coverage limits: no season can be certified as a complete historical season from this file alone. Historical NFL and college roster, rule, postseason and accuracy work remains open.

### `logos (2).js`

- Status: obsolete duplicate source, not the loaded logo module. Removed in this pass.
- What it did: loaded UFL and CFL logo PNG files from `logos/`, trimmed empty padding, and kept a lettered fallback for missing art.
- Current replacement: `expansion/logos.js` is the module copied by the build. It loads the packaged club art, trims empty padding, caps badge canvases at 384 px (160 px on weak devices or Perf Mode), bounds the badge URL cache, and keeps original shield fallbacks.
- Dependency check: no build, script, style, test or documentation reference to `logos (2).js` exists. The `logos/` art directory and `expansion/logos.js` remain in place.

### Other sources named in the master request

- The workspace contains no uploaded commentary recordings, historical roster packs, game packs, playbook packs or additional logo art beyond the files above.
- The Vitrilx and RBC Remake sites are outside this repository. No code or assets were copied from them. Use only resources with clear authorization and credits.
- Older removed packs (`RetroBowlNIL-main.zip`, `cfbfastR-main.zip`) are not present in the current tree. See `docs/asset-pack-sources.md`.

## Dead shell cleanup in this pass

- Removed 43 top-level `expansion/*.js` files that carry the header `Data only; no engine mutation`, totaling 1,445 lines and 210,710 bytes.
- Every one had zero external references in runtime JavaScript, tests, tools, styles or `host.html`. All 43 were still copied and script-tagged by `.github/workflows/pages.yml`.
- Removed 86 workflow check and copy lines and 43 script tags. `expansion/` now has 141 top-level JS sources, down from 184.
- Added `tools/check-expansion-runtime.mjs`. It scans top-level expansion modules for the `Data only; no engine mutation` header and fails if any has no reference in runtime code, tests, tools, styles or `host.html`. The build workflow does not count as a caller.
- Removed shell names include `expansion-hall-of-fame.js`, `expansion-instant-classics.js`, `expansion-record-book.js`, `expansion-football-history-center.js`, `expansion-football-eras-hub.js`, `expansion-football-museum.js`, `expansion-team-builder.js`, `expansion-settings-options.js`, `expansion-nfl-moments.js`, `expansion-cfb-reference.js` and other local-only creator and show shells.
- Larger unreferenced modules such as `finances-facilities.js`, `team-identities.js`, `nfl-draft-war-room.js`, `offseason-calendar.js`, `long-term-simulation.js`, `player-development.js`, `player-creation.js`, `expansion-film-room.js`, `expansion-box-score.js` and `expansion-analytics-center.js` remain. They are not referenced by current runtime code or tests. Do not count them as connected features. They need a separate dependency review before removal or wiring.

## Phase checklist

| Phase | Scope | Status | Evidence and next work |
| --- | --- | --- | --- |
| 1 | Repository and file integration | In progress | Baseline checked. Century ZIP already imported through `import-cfb-century.py` with 101 lazy season files and tests. Removed 43 unreferenced shell files (1,445 lines, 210,710 bytes) plus unreferenced root duplicate `logos (2).js`; removed 86 workflow lines and 43 script tags. Added `check-expansion-runtime.mjs` guard. Still needed: unified asset manager, startup asset budget, authorized external pack review. |
| 2 | Complete football universe | In progress | College and NFL are native; UFL and CFL modules and local-league tools exist; high-school and career entry points exist. Not built or connected: middle school, freshman, junior varsity, JUCO, Division III progression and cross-level player movement. |
| 3 | Complete game mode expansion | In progress | Explore Features and dashboards expose Coach, Career, Practice, Historic Moments, local leagues, Football IQ, Playbook Designer, CFL and UFL. Several modes are partial or only reachable inside another flow. Removed shells are no longer loaded. No end-to-end menu and playthrough audit exists. |
| 4 | Historical football database | In progress | NFL archive, roster and draft modules exist. College archive covers observed matchups and conferences only. No season is certified complete; no score, roster, ranking or postseason data comes from the Century file. Missing players must stay unknown, not fictional. |
| 5 | Player database and face system | In progress | Appearance registry and fallback face code exist. The historical appearances shell was removed as unreferenced. Historical face coverage remains generic; the registry reported zero verified reference portraits. Eli Manning, Stetson Bennett, Felipe Franks and D'Eriq King appearance fixes are not verified. |
| 6 | Complete Historic Moments overhaul | In progress | Fourteen curated moments and exact-state injection are unit-tested. Historic moment creator and NFL moments data shells were removed as unreferenced. The full requested list, historical roster variants, live launch checks, personal saved moments and replay of alternate outcomes remain incomplete. |
| 7 | Commentary engine | In progress | Stat commentary and event feed have unit tests, including player-name normalization. The commentary director shell was removed as unreferenced. No uploaded announcer recordings exist in the workspace. Live timing, overlap prevention, end-of-game silence and mobile speech audio remain unverified. |
| 8 | Television broadcast experience | In progress | Modern and classic scorebug packages, result graphics and pregame modules exist and are tested in part. The broadcast creator and director shells were removed as unreferenced. Stand-alone SEC Network, Big Ten Network and ACC Network packages are still missing per known issues. A full network and era matrix in live games is not done. |
| 9 | Gameplay engine overhaul | In progress | Hook modules exist for passing, catching, rushing, blocking, tackling, kicking, punting, returns, pocket movement, QB scramble, lineups and sliders. Most are tested only in Node or source checks. No full played-game checklist covers every requested mechanic. |
| 10 | Joystick and mobile control system | In progress | `expansion/joystick.js`, QB scramble and pocket blocking modules are loaded by the build. The accessibility shell was removed as unreferenced. Joystick size, placement, sensitivity, full touch coverage and controller support are not verified or complete. Physical devices are untested. |
| 11 | Advanced pixel football playbook | In progress | Playbook Command Center and Designer have 13 native-route concepts, 14 offensive systems and 11 defensive packages with CPU scheme hooks. Route drawing, blocking assignment drawing, coverage shells and full share and import flow are incomplete. |
| 12 | Football intelligence and CPU coaching | In progress | Football IQ has team identities, offensive and defensive schemes, weather and crowd modifiers, game plans and CPU timeout logic with passing unit tests. The CPU coaching shell was removed as unreferenced. True Coach Mode jump-in, CPU fourth-down overrides and live full-game confirmation remain open. |
| 13 | Penalty and officiating system | In progress | Penalty engine, play clock, referee presentation and review hooks exist. Penalty and enforcement tests pass in part. The live human accept or decline prompt, targeting disqualification, offsetting calls and all rule families still need a browser checklist. |
| 14 | Practice Mode | In progress | Practice Mode and Practice Settings are loaded. The V0.8.4 exit and keyboard-isolation fix is in `main`. Practice settings tests passed 10 of 10 in this pass. Indoor facility, full drill list, custom scenarios and Coach or Career entry are not verified. |
| 15 | Dynasty and franchise intelligence | In progress | Coaching staff and NFL franchise modules are wired and tested in part. Several larger dynasty modules (player development, offseason calendar, long-term simulation, finances) have no runtime callers and are not counted as connected. No complete multi-season playthrough verifies CPU organizations or every subsystem together. |
| 16 | Recruiting revolution | In progress | Recruiting v2 and Recruiting Central include pipelines, visits, offers, scouting, NIL, commitments, transfers and Signing Day data with tests. The scouting intelligence shell was removed as unreferenced. National Signing Day broadcast, full CPU recruiting behavior and live mobile UI are not verified. |
| 17 | Live NFL Draft | In progress | Native draft hooks, historical draft class data and draft tests exist. The local-only draft war room module remains unreferenced; the draft class creator shell was removed. Neither is counted as a connected draft feature. Seven-round live war room, accurate next-year historical class connection and commissioner presentation are not verified in a real franchise. |
| 18 | Career Mode | In progress | Career settings and native high-school and college entry points exist. The career journey and historical career shells were removed as unreferenced. The full multi-level path, personal storylines, GPA and eligibility effects, retirement and player-to-coach continuation are incomplete. |
| 19 | Interactive World View | In progress | World View and building registry modules are wired with tests and compact save handling. The eras hub, history center and museum shells were removed as unreferenced. Campus and City pixel scenes are not complete; some buildings still use generic or missing destinations. Every building opening a real feature is not verified. |
| 20 | College GameDay and sports media | In progress | College GameDay module exists with broadcast tests. Network, news, halftime, postgame, awards-night and dynamic-interviews shells were removed as unreferenced. Weekly headlines driven by real universe events, CFP reveal show, Selection Sunday and full media graphics are incomplete. |
| 21 | Historical and custom league rules | In progress | Dynasty rules, era mode, League Rules menu and CFL mode modules exist. The Century conference realignment plan test passes. The rules editor, conference realignment and alternate history shells were removed as unreferenced. Full custom rules UI, automatic year-by-year historical rules, realignment effects and authentic CFL 12-player rules and field are not verified. |
| 22 | Stadiums, facilities and finances | In progress | V0.19.0 Stadium Builder passed live synthetic browser checks for dialog, pricing, preview paint, mock wallet save and painted tile canvas. A local-only finances and facilities module has no callers and is not counted as connected. Attendance, concessions, maintenance tradeoffs and CPU finances are incomplete. |
| 23 | Crowd, weather and atmosphere | In progress | Stadium atmosphere and weather modules exist; weather and crowd modifiers have unit tests. Crowd color and alternate uniform reverting after kickoff is not verified fixed. Audio rights review and physical audio checks are pending. |
| 24 | True Coach Mode and simulation | In progress | Clock, timeout and simulation hooks exist. Native pause and resume passed earlier local checks. Jumping into a simulated game without resetting score, time, possession, stats or injuries is not verified and is listed as open. |
| 25 | Statistics Central and record book | In progress | Film Room logic lives in Football IQ with native stat parsing tests. The record book shell was removed as unreferenced; analytics center, film room and box score local-only modules remain unreferenced and are not counted as connected. The global sortable and filterable Stats Central with historical splits is incomplete. |
| 26 | Trophy Room, Hall of Fame and Instant Classics | In progress | Trophy Room and save-management modules are wired and unit-tested. Hall of Fame, Instant Classics, record book, awards-night and championship-experience shells were removed as unreferenced. Real career trophies, records feeding the room, replayable saved classics and highlight reels are not verified end to end. |
| 27 | Customization and creation center | In progress | Uniform designer, league creator, playbook designer and community share codes are wired and tested in part. Creator and customization shells (team, coach, draft class, historic moment, broadcast, roster, rules, conference realignment and others) were removed as unreferenced. Full validated import and export is incomplete. |
| 28 | Additional features | In progress | Save management, uniform designer, gameplay sliders and long-term simulation modules exist; some only have unit-level coverage. Accessibility, rivalry, awards, background and several other shells were removed as unreferenced. Most listed extras are not started or verified: relocation, naming rights, skill trees, Combine minigames, controller support, multiple save-slot live checks, cloud saves and local multiplayer. |
| 29 | User interface redesign | In progress | Galaxy treatment and pixel styling exist. V0.19.0 live browser checks passed for the main hub at 390×844, 320×568, 768×1024, 844×390 and 1366×768 with no menu overlap or clipping. Authorized main-menu art with Malik Nabers and Nate Frazier is not added; Options version, pause overlap and full menu consistency remain unverified. |
| 30 | Fix every known bug | In progress | V0.19.0 fixed mobile result banners, the disconnected Stadium Builder, portrait hub clipping, the native stadium picker overwrite and old stadium polling. This pass removed 43 unreferenced shell files from the live build. Many listed bugs remain open or unverified: live Historic Moments launch, historical faces, roster and GPA errors, practice inputs, CFL fields, commentary overlap and more. |
| 31 | Performance and technical quality | In progress | V0.19.0 compaction and cache-bound tests pass. Century archive loads one season file on demand and caches it. This pass removes 43 dead scripts and 210,710 bytes of loaded code from the build, with no speedup claimed. No physical-device FPS or memory trace exists. Unified lazy asset management, compression, audio caching and startup timing are not done. |
| 32 | Connect everything | In progress | Several systems share native state or save fields: coaching staff, recruiting, stadium, franchise, world view, save backups. The full story from high-school player to recruit, draft, pro records, commentary, Hall of Fame and coach is not connected or tested. |
| 33 | Development execution protocol | Implemented | Baseline and upload audit recorded above. This file is the persistent 35-phase checklist. `tools/check-project-perfection.mjs` checks phase numbers, canonical titles, allowed status values and summary counts. `tools/check-expansion-runtime.mjs` blocks unreferenced data-only shells. Both run in the regression workflow. |
| 34 | Comprehensive quality assurance | In progress | This pass ran `test-cfb-century.py`, `cfb-century.test.mjs`, `feature-hub.test.mjs`, `memory.test.mjs`, `tests/long-game.test.mjs` (28 passed), `practice-settings.test.mjs` (10 passed), checklist and dead-shell guards, 61 focused Node tests after cleanup, 24 College GameDay and commentary tests after rebase, and 141-file syntax checks. Earlier V0.19.0 focused suites passed with one skip. Live cleanup build `FFD67F97` loaded the hub and STADIUM card in a browser. No full live played-game suite, save-migration matrix or physical-device pass exists. |
| 35 | Release and deployment | In progress | GitHub Pages is the only official target. Baseline V0.19.0 was verified live at build C8F72DA8. Cleanup code commit `ffd67f97` deployed as build `FFD67F97`; both workflows passed, `release.json` matched, removed shells were absent, and the live hub opened with no page errors. This is not a game release: no version bump or in-game update note is claimed. |

## Immediate next slices

1. **Live browser QA on V0.19.0:** play a college and NFL home game with a custom stadium; check the tile, dome roof, save reload, Coach header, native pause and resume. Record evidence. No new historical claims until this is done.
2. **Dependency review for larger zero-caller modules:** decide for each whether to wire it to runtime code with tests or remove it. Do not describe them as complete.
3. **Narrow bug fixes with proof:** reproduce the practice number-input and backspace bug, Historic Moments auto-launch, Options version label and duplicate commentary on the live build before changing them. Add focused tests.
4. **Historical data gaps:** add licensed score, roster, ranking, postseason and rule sources. Keep every incomplete season labeled as a preview and never fill missing real players with fictional ones.
5. **Physical-device pass:** run the required phone, tablet and Chromebook checklist. Browser emulation is not a physical-device pass.
6. **Performance measurement:** record startup, memory and frame timing on weak hardware before claiming speedups.

## Blockers

- No licensed historical roster, appearance, audio or broadcast asset packs for the missing data.
- No physical iPhone, Android, tablet or Chromebook access in this environment.
- The 35-phase scope is far larger than one development pass. Work continues from this checklist one verified slice at a time.
