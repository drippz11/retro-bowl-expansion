# Development status

Updated: 2026-12-29

## Repository state

- Official repo: https://github.com/drippz11/retro-bowl-expansion
- Latest deployed stable release before this batch: merge `fa980a48`, release `0.7.2`, live build `FA980A48` with the automated all-time engine and four methods. This batch is a normal pull request from `historical-d2-rosters` based on `origin/main`; verify the live build before claiming deployment.
- Permanent roadmap: `DEVELOPMENT_ROADMAP.md`. All previous and new feature requests, dependencies, tests and remaining work are tracked there.
- Both GitHub workflows have `workflow` permission and pass on `main`: "Build Retro Bowl Expansion" and "Expansion regression tests".
- Terminal push works: official GitHub CLI 2.108.0 installed in `/tmp/ghbin`, device login as `drippz11` with scopes `repo` and `workflow`, `gh auth setup-git` configured. No credentials are stored in the repo.

## Current branch

- Local branch `hist-college-era-rules` from `53fd14d`.
- Deployed in PR #17: NFL historical roster importer fixed (old club codes, earliest complete week per club). 2002–2025 all 32/32 clubs, 24 selectable seasons.
- Deployed in PR #18: historical college school-name matching fixed (trailing St -> State, NCAA abbreviations, Miami OH mapping). 2013 211 lineups, 2018 217, 2022 242, 2024 231, 2025 379; FCS 70–105 schools for 2013–2024.
- Deployed in PR #20: `expansion/appearance.js` persistent ID-based appearance registry and duplicate audit; NFL historical opening uses distinct native portrait indexes; imported college lineups use the registry. Branding patch replaces in-game "Retro Bowl Ultimate" text.
- Deployed in PR #21: official school Division II archives (Hillsdale, Grand Valley State, Northwest Missouri State, Valdosta State, Pittsburg State), 79 school-seasons, 9,200 parsed players, cached in `expansion/official-college-rosters.json`. Importer 3,470 lineups, first D2 seasons 2006–2008, D2 3–6 schools/year for 2009–2024. Coverage report has `officialCollegeSources` per-season detail; 6 school-seasons incomplete (missing P or K).
- Deployed in PR #22–#24: full-screen Coach Mode settings, 2009 SEC and classic Pac-12 conference presets, opening-era start flow and NFL fantasy draft.
- Unreleased in PR for batch 6: historical college Coach Mode CFP postseason adapter. `expansion/historical-postseason.js` selects the native 4-team CFP for seasons 2014–2023 and the 12-team CFP for 2024+, and `expansion/patch-historical-postseason.mjs` wires that size into `RBC27Playoffs` (`chosen`, `cycle`, `sync`) and hides the manual playoff-size Options row while locked. BCS 1998–2013 bowl selection, FCS, Division II, recruiting, NIL, portal and calendar adapters are still missing, so college starts keep ROSTER PREVIEW.
- Deployed in PR #25: historical college Coach Mode overtime rules follow the selected season year through `expansion/patch-college-overtime.mjs` and `expansion/dynasty-rules.js` helpers. Every year 1998–2026 has bowl/playoff, FCS, Division II and overtime metadata in `expansion/coach-eras.js`.
- Latest batch: automated all-time engine (`expansion/all-time-engine.js`) with four methods (`best-season`, `best-career`, `era-adjusted-greatest`, `custom`). Builds 24-player lineups for 410 of 459 playable teams (378 college + 32 NFL), 1,640 generated method lineups total; 49 playable college teams have no verified roster data and stay unavailable. Exhibition picker has an ALL-TIME option, method selector, per-player season and qualification text, and per-slot customizer. Dashboard reports 3,470 college lineups / 83,280 players, 24 NFL seasons / 18,432 players, 0 verified faces, 0 complete seasons and 410 generated all-time teams. Imported lineups have position-based rating estimates and no verified stats/awards; qualification text states this limit. Photo matching and manual portrait editor are not built yet.
- Latest batch: historical roster coverage batch 2 for the Complete Historical Football Universe assignment. Added 11 official Division II archives (West Florida, CSU Pueblo, Minnesota Duluth, Augustana, Emporia State, Washburn, Central Washington, Ashland, Wayne State, Missouri Western, Nebraska-Kearney) to `expansion/import-college-official.py` and refreshed `expansion/official-college-rosters.json`. Cache now has 23 schools, 336 verified school-seasons and 37,793 parsed players. The 11 new archives add 164 school-seasons and 18,519 players. Six existing archive page errors stay logged; no data is invented. Build importer and coverage report merge the cache automatically.
- Previous batch: optional Campus View and NFL City View foundation (`expansion/world-view.js`). Both views are OFF by default and toggled in the native Options `WORLD VIEW` row or saved settings. Adds a procedural pixel-art canvas world, pan/zoom/touch/pinch/keyboard camera, 19 campus buildings and 18 NFL city buildings with 7 college and 6 NFL presets, building selection panel, existing-menu shortcuts, grid move/rotate/undo/redo/reset layout, weather/day-night overlays, minimap and saved settings in `rb_expansion_world_v1`. NFL facility levels read `RBC27FranchiseCore.office(state).facilities` and upgrades use native coaching credits. Campus levels stay visual in this batch. No external assets and no rendering while closed.
- No changes to native engine identity, controls, saves, or pixel art. Played and simulated overtime snaps use the existing native overtime coordinator with year-aware conditions.

## Architecture map

- Build: `.github/workflows/pages.yml` fetches upstream `jaxsonbunch/retro-bowl-modded` at `8ebdbef6a03ec1cfa385483e28391208429b2c66`, applies `expansion/patch-*.mjs` (including `patch-college-overtime.mjs` for era overtime rules), copies `expansion/*.js`, appends script tags to game HTML, copies `expansion/host.html` to `site/index.html`, stamps the release, uploads and deploys Pages.
- College era metadata: `expansion/coach-eras.js` holds the year profiles and sources; `expansion/dynasty-rules.js` exposes the active Coach Mode season helpers `collegeOvertime`, `collegeOtPatChoice`, `collegeOtForcedTwo` and `collegeOtShootout`; `expansion/patch-college-overtime.mjs` wires those helpers into native college overtime setup, PAT choice, conversion and simulated-kick checks.
- Tests: `.github/workflows/expansion-tests.yml` runs expansion, asset-packs, playbook-system, native-version, stats-voices, college-presentation, dynasty-rules, appearance, all-time-engine and the Python roster/archive/exhibition/official-school checks. Pages build also runs `coach-roster-preview.test.mjs` and `historical-loader.test.mjs` with `RBU_GAME_DIR`.
- Historical college: `expansion/historical-rosters.js` (curated 1998 packs) plus build-time `expansion/import-historical-exhibition.py` (CFBD 2009–2025 + NCAA history 2013–2025) into `RBUImportedRosterIndex`; used by exhibition year picker and college Coach Mode opening-roster preview for years with at least 100 covered schools (2009–2025).
- Historical NFL: `expansion/import-nfl-history.py` writes `expansion-nfl-roster-index.js` and `nfl-historical-coverage.json`. `expansion/nfl-history.js` validates 32 clubs × 24 slots. `expansion/patch-historical-nfl.mjs` feeds the selected year into native NFL league creation. `expansion/dynasty-rules.js` stores per-save rule mode and the NFL overtime adapter.
- Broadcast: `expansion/classic-broadcast.js`, `expansion/broadcast-presentation.js`, `expansion/pregame.js`, `expansion/stat-commentary.js`.

## Known gaps and next tasks

- Historical college coverage: 2009–2012 FBS has 103–110 schools (CFBD; FCS not in source). 2013–2024 has 128–137 FBS and 70–105 FCS schools after the batch 2 name fix. Division II has 1 school in 2006–2008, 2–3 in 2009–2012, 3–6 in 2013–2024 from official school archives (5 schools total) and 113 in 2025. 2004–2005 and 2008 FBS/FCS still have no playable lineups from CFBD. 1998–2003 have curated packs only (Tennessee, Montana, Harding; more research queued).
- NFL 1998–2001 cannot load into the 32-club native league yet; needs 30/31-club handling and expansion/relocation team mapping.
- Ratings, ages, portraits and jersey-display are estimates in historical modes; source citations remain in the data files. Appearance database has 0 verified and 0 approximate likenesses; all faces are generic fallbacks until photo references are added. Face scan editor UI is not built yet.
- Historical college Coach Mode overtime now follows the selected start season's NCAA rules (1998–2018, 2019–2020, 2021+), and the CFP field follows the season automatically (4 teams 2014–2023, 12 teams 2024+). BCS 1998–2013 bowl selection, FCS and Division II brackets, schedule, recruiting, NIL, portal, eligibility and calendar adapters are not built. Historical college starts keep the ROSTER PREVIEW label.
- Historical NCAA 2004–2008 FBS/FCS remain blocked on positions: open bulk sources have mostly unknown positions; official school archives now work for individual schools (D2 added). Division II coverage is 5 schools, not all 160.
- UI and gameplay verification is data-level and static-page inspection, not full play-through testing.

## Historical DII archive batch (current PR)

- Added 7 verified Sidearm school archives to `expansion/import-college-official.py`: Colorado Mines, Slippery Rock, Shepherd, Minnesota State, Lenoir-Rhyne, Ouachita Baptist, Harding. Seasons 2012–2025 requested; 93 school-seasons accepted, 6 rejected/missing and logged in cache errors.
- `expansion/official-college-rosters.json`: 23 schools, 336 school-seasons, 37,793 parsed players; all seasons include source URL, player names, positions, class, jersey, height, weight and hometown where published. 11 official DII archives were added in roster batch 2 (164 school-seasons, 18,519 players).
- No native game, save, player or historical fact was invented; missing seasons stay missing. DII remains incomplete: 5 new schools plus 7 archives are not all 160 native DII teams.
- Next resume point: after this PR merges and live dashboard reflects the extra lineups, build verified player detail and facescan foundation, then native UI pixel-menu work on the Coach Mode Scorebug standard.

## Pixelated League Rules batch (current PR)

- `expansion/dynasty-rules.js` now applies `dialog.rbu-league-pixel` styling with RBUBoot pixel font, square pixel borders, beveled buttons, pixel selects and a Galaxy starfield, matching the Coach Mode Scorebug menu standard. All ERA / RULES / CONFERENCES behavior is unchanged.
- `expansion/dynasty-rules.test.mjs` includes a regression test for the pixel treatment; all 8 rules tests pass.
- Prior DII batch live verification (`ef680c4d`): 3,550 college lineups, 85,200 players, 412 all-time teams, 47 unavailable, 0 duplicate warnings. Visual browser inspection of the new pixel menu was not done in this session; verify desktop and mobile before further UI restyling.
- Resume next: verified player detail/facescan foundation and the remaining UI modules (Options organization, Franchise Dashboard, Customization Hub, manual portrait editor).

## NFL Franchise Central batch (current PR)

- Inspected native NFL franchise systems: `RBC27FranchiseCore` in the upstream build owns 32 clubs, 24-slot rosters, salary/years contracts, cap ceiling/payroll/room/draft reserve, free-agent market, offseason rounds, draft, development, retirement, depth chart (`lineup`, `toggleStarter`, `bench`) and office staff. `RBC27ProLeague` owns the dynasty NFL league state (`state()`) and embedded native Franchise screens; `RBC27FranchiseCore` must not be duplicated or replaced.
- New `expansion/nfl-franchise.js`: 8 roles, 8 presets, 13 delegation duties, saved settings/saveFields hook, pixel Franchise Central UI with 8 functional pages and native Options row (`NFL FRANCHISE`). Uses real native state only; contract guarantees/dead cap are null and clearly labeled not tracked.
- New `expansion/nfl-franchise.test.mjs`: 3 tests pass locally. `patch-broadcast-settings.mjs` adds the `NflFranchise` options row at `LEFT_X, DAY_Y[4] + 32`; applied patch was syntax-checked against the upstream settings file.
- Visual browser check of the new dashboard was not done; check button placement and mobile layout after deployment.
- Resume: complete remaining franchise features in assignment priority order, starting with roster list rules (practice squad/IR/PUP/waivers), expanded contract/cap structures (bonuses/guarantees/dead cap/restructures), trade center, free agency, scouting/combine/reports, draft, staff/scheme, development, historical NFL rules, offseason/weekly flow, owner/stadium/create-team/relocation/expansion, commissioner/multi-team, legacy/HOF/records, seeded long-term tests.
