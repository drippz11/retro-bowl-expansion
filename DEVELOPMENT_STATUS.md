# Development status

Updated: 2026-12-29

## Repository state

- Official repo: https://github.com/drippz11/retro-bowl-expansion
- Verified remote `main` HEAD: `59da7e3b059e63c68869e8577643c29dd932a3a7` (PR #17 merged: "Expand NFL historical rosters to 2002-2025 and fix importer").
- Production site https://drippz11.github.io/retro-bowl-expansion/ serves build `59DA7E3B` with 24 selectable NFL seasons (2002–2025). Host page shows the PR #17 release notes.
- Both GitHub workflows have `workflow` permission and pass on `main`: "Build Retro Bowl Expansion" and "Expansion regression tests".
- Terminal push works: official GitHub CLI 2.108.0 installed in `/tmp/ghbin`, device login as `drippz11` with scopes `repo` and `workflow`, `gh auth setup-git` configured. No credentials are stored in the repo.

## Current branch

- Local branch `hist-ncaa-coverage-batch2` from `59da7e3`.
- Deployed in PR #17: NFL historical roster importer fixed (old club codes, earliest complete week per club). 2002–2025 all 32/32 clubs, 24 selectable seasons.
- Unreleased in PR for batch 2: historical college school-name matching fixed (trailing St -> State, NCAA abbreviations, Miami OH mapping). Local full importer run: 2013 211 lineups, 2018 217, 2022 242, 2024 231, 2025 379; FCS 70–105 schools for 2013–2024.
- No changes to native engine, controls, saves, or pixel art.

## Architecture map

- Build: `.github/workflows/pages.yml` fetches upstream `jaxsonbunch/retro-bowl-modded` at `8ebdbef6a03ec1cfa385483e28391208429b2c66`, applies `expansion/patch-*.mjs`, copies `expansion/*.js`, appends script tags to game HTML, copies `expansion/host.html` to `site/index.html`, stamps the release, uploads and deploys Pages.
- Tests: `.github/workflows/expansion-tests.yml` runs expansion, asset-packs, playbook-system, native-version, stats-voices, college-presentation, dynasty-rules and the Python roster/archive/exhibition checks. Pages build also runs `coach-roster-preview.test.mjs` and `historical-loader.test.mjs` with `RBU_GAME_DIR`.
- Historical college: `expansion/historical-rosters.js` (curated 1998 packs) plus build-time `expansion/import-historical-exhibition.py` (CFBD 2009–2025 + NCAA history 2013–2025) into `RBUImportedRosterIndex`; used by exhibition year picker and college Coach Mode opening-roster preview for years with at least 100 covered schools (2009–2025).
- Historical NFL: `expansion/import-nfl-history.py` writes `expansion-nfl-roster-index.js` and `nfl-historical-coverage.json`. `expansion/nfl-history.js` validates 32 clubs × 24 slots. `expansion/patch-historical-nfl.mjs` feeds the selected year into native NFL league creation. `expansion/dynasty-rules.js` stores per-save rule mode and the NFL overtime adapter.
- Broadcast: `expansion/classic-broadcast.js`, `expansion/broadcast-presentation.js`, `expansion/pregame.js`, `expansion/stat-commentary.js`.

## Known gaps and next tasks

- Historical college coverage: 2009–2012 FBS has 103–110 schools (CFBD; FCS not in source). 2013–2024 has 128–137 FBS and 70–105 FCS schools after the batch 2 name fix; D2 has almost none. 2025 has 379 of 381 native schools (138 FBS, 125 FCS, 116 D2). 2004–2008 have no playable lineups from CFBD (2004 positions are mostly NA; 2008 has valid positions but no school completes all 24 slots). 1998–2003 have curated packs only (Tennessee, Montana, Harding; more research queued).
- NFL 1998–2001 cannot load into the 32-club native league yet; needs 30/31-club handling and expansion/relocation team mapping.
- Ratings, ages, portraits and jersey-display are estimates in historical modes; source citations remain in the data files.
- College Coach Mode historical starts still use modern rules, conferences and calendar. BCS/CFP, recruiting, NIL, portal and schedule adapters are not built. Coach Mode labels non-2026 years as ROSTER PREVIEW.
- UI and gameplay verification is data-level and static-page inspection, not full play-through testing.
