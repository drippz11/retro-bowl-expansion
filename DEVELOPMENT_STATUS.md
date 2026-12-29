# Development status

Updated: 2026-12-29

## Repository state

- Official repo: https://github.com/drippz11/retro-bowl-expansion
- Verified remote `main` HEAD: `bc6e719a5a9bc486fa523596f558c5a39bfb65cf` (PR #16 merged: "Match real network scorebugs, scoring animations and two-person booths").
- Production site https://drippz11.github.io/retro-bowl-expansion/ serves build `BC6E719A`. Live `js/expansion-classic-broadcast.js` (31,436 bytes), `js/expansion-stat-commentary.js` (40,071 bytes) and `js/expansion-broadcast-presentation.js` (50,045 bytes, includes `scoreFlash`) match the merged commit. Host page shows the PR #16 release notes.
- Both GitHub workflows have `workflow` permission and pass on `main`: "Build Retro Bowl Expansion" and "Expansion regression tests".
- Terminal push works: official GitHub CLI 2.108.0 installed in `/tmp/ghbin`, device login as `drippz11` with scopes `repo` and `workflow`, `gh auth setup-git` configured. No credentials are stored in the repo.

## Current branch

- Local branch `hist-nfl-rosters-batch1` from `bc6e719`.
- NFL historical roster importer fixed (old club codes, earliest complete week per club). Local full importer run: 2002–2025 all 32/32 clubs, 24 selectable seasons. Previous deployed build had 7.
- No changes to native engine, controls, saves, or pixel art.

## Architecture map

- Build: `.github/workflows/pages.yml` fetches upstream `jaxsonbunch/retro-bowl-modded` at `8ebdbef6a03ec1cfa385483e28391208429b2c66`, applies `expansion/patch-*.mjs`, copies `expansion/*.js`, appends script tags to game HTML, copies `expansion/host.html` to `site/index.html`, stamps the release, uploads and deploys Pages.
- Tests: `.github/workflows/expansion-tests.yml` runs expansion, asset-packs, playbook-system, native-version, stats-voices, college-presentation, dynasty-rules and the Python roster/archive checks. Pages build also runs `coach-roster-preview.test.mjs` and `historical-loader.test.mjs` with `RBU_GAME_DIR`.
- Historical college: `expansion/historical-rosters.js` (curated 1998 packs) plus build-time `expansion/import-historical-exhibition.py` (CFBD 2009–2025 + NCAA history 2013–2025) into `RBUImportedRosterIndex`; used by exhibition year picker and college Coach Mode opening-roster preview for years with at least 100 covered schools (2009–2025).
- Historical NFL: `expansion/import-nfl-history.py` writes `expansion-nfl-roster-index.js` and `nfl-historical-coverage.json`. `expansion/nfl-history.js` validates 32 clubs × 24 slots. `expansion/patch-historical-nfl.mjs` feeds the selected year into native NFL league creation. `expansion/dynasty-rules.js` stores per-save rule mode and the NFL overtime adapter.
- Broadcast: `expansion/classic-broadcast.js`, `expansion/broadcast-presentation.js`, `expansion/pregame.js`, `expansion/stat-commentary.js`.

## Known gaps and next tasks

- Historical college coverage: 2004–2008 have no playable lineups from CFBD (2004 positions are mostly NA; 2008 has valid positions but no school completes all 24 slots). 1998–2003 have curated packs only (Tennessee, Montana, Harding; more research queued). FCS has partial imported coverage; D2 has almost none.
- NFL 1998–2001 cannot load into the 32-club native league yet; needs 30/31-club handling and expansion/relocation team mapping.
- Ratings, ages, portraits and jersey-display are estimates in historical modes; source citations remain in the data files.
- College Coach Mode historical starts still use modern rules, conferences and calendar. BCS/CFP, recruiting, NIL, portal and schedule adapters are not built. Coach Mode labels non-2026 years as ROSTER PREVIEW.
- UI and gameplay verification is data-level and static-page inspection, not full play-through testing.
