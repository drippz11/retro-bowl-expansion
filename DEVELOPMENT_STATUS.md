# Development status

Updated: 2026-12-29

## Repository state

- Official repo: https://github.com/drippz11/retro-bowl-expansion
- Verified remote `main` HEAD: `7a2671578a0db4925dd22db9f9ac3c362ccbe422` ("Retry Pages deployment of current historical roster and rules update without content changes").
- Production site https://drippz11.github.io/retro-bowl-expansion/ serves build `7A267157`.
- Local branch `broadcast-on-main` is rebased onto `7a26715` and passes 96/96 tests; push is still blocked by missing Git credentials.
- The earlier agent's reported change ("6 files, +63/-5") is **not on GitHub**. All 15 PRs are merged, no open PRs, and no branch holds unmerged work. `67e45acf` is 7 files, +129/-21. That change cannot be recovered from GitHub; an exported diff is needed if it still exists.
- Push from this workspace is **not possible**: no Git credentials are available (`git push --dry-run` is rejected). All work below is committed locally on branch `fix/faces-and-milestone`.

## Architecture map

- Build: `.github/workflows/pages.yml` fetches upstream `jaxsonbunch/retro-bowl-modded` at `8ebdbef6a03ec1cfa385483e28391208429b2c66`, applies `expansion/patch-*.mjs`, copies `expansion/*.js`, appends script tags to the game HTML, copies `expansion/host.html` to `site/index.html`, runs `stamp-release.mjs` (`EXPANSION_RELEASE`, default `0.1`), uploads and deploys Pages.
- Tests: `.github/workflows/expansion-tests.yml` runs `expansion.test.mjs`, `asset-packs.test.mjs`, `playbook-system.test.mjs`, `native-version.test.mjs`. The Pages build also runs `historical-loader.test.mjs` (needs `RBU_GAME_DIR`) plus `stats-voices` / `college-presentation` style checks through `expansion.test.mjs`.
- Engine integration: `expansion/patch-presentation.mjs` (menu, splash, CSS), `patch-commentary.mjs`, `patch-broadcast-settings.mjs`, `patch-historical-exhibition.mjs` (native `fillMatchList`), `patch-coach-year.mjs`, `patch-matchup-defaults.mjs`, `patch-player-stat-strip.mjs`, `patch-native-version.mjs`.
- Native roster/face model: each native player map holds `skin` (0–2), `face_y`, `face_x` (0–7), `face_set` (0–2) and `rb_facescan_id`. 96 distinct faces exist per face set. `s_face_from_set` maps (skin, face_y) to one of 12 sprites and face_set to the alternate atlas.
- Historical packs: `expansion/historical-rosters.js` (10 packs, 24 players each, unique `portrait` 0–95 per team), validated/loaded by `expansion/historical-exhibition.js` and `exhibition-year-ui.js`.
- Broadcast: `expansion/classic-broadcast.js` (scorebug layouts), `expansion/broadcast-presentation.js` (event graphics, network profiles, families), `expansion/pregame.js` (pregame cards, verified season stat catalog), `expansion/stat-commentary.js` (voices, announcements, stat narration).
- Saves/settings: `expansion/broadcast-settings.js` (localStorage `rbu-broadcast-settings-v1`), `stadium-atmosphere.js`, `asset-packs.js`, `playbook-system.js`.

## Completed in this local branch

- Scorebugs: all 22 network styles redrawn to match the 2025 broadcast reference photos (downloaded from the Awful Announcing 2025 scorebug roundup and the SI/ESPN Week 0 photo). ESPN uses white score cards; ABC/SEC/ACC/CFP share the blitz tower with white numerals; CBS uses the silver/possession bar; FOX/Big Ten/NFL on FOX use team panels with a black clock strip; NBC/SNF use the rounded center-clock bar; CW, TNT, USA, FloSports, SWAC TV, Prime Video and Netflix use distinct condensed bars.
- Animations: per-network scoring card looks and entrance keyframes, full-field scoring sweep, score-change animation, and per-network pregame intro family.
- Booth: female AI clips deleted from repo and workflow; robotic/novelty/legacy desktop voices rejected; each network has a lead commentator and a distinct color analyst with network-specific analyst lines.
- Tests: 96/96 pass locally after the rebase onto `7a26715` (including remote main's tests).

- Faces verified in the live production game: every historical/all-time pack maps to 24 distinct native sprites; all-time Georgia roster screen shows distinct faces.
- Commentary: female/robotic voices never selected; studio clips (female AI) no longer registered; every selectable network has a booth profile with its own preferred voices, rate and pitch; live switch updates the booth.
- Pregame: Stockton (2025) line adds 14 games; speech says "2,894 passing yards", games, interceptions, rushing yards and rushing touchdowns; richer team-colored cards.
- Scorebugs: separate ESPN (red rule, white score blocks), ABC (white ticker strip, black glass) and SEC-inspired (gold rule, navy body) treatments; other networks keep their own layouts.

## Known gaps

- Scorebugs are original CSS approximations built from 2025 reference photos; network logos are deliberately replaced by color roundels with team abbreviations because logos are not licensed.
- Coach-mode week 0/1 "returning player" stats only exist where the verified catalog has the school (Georgia, Georgia Tech, Texas, Ohio State, etc.). No last-year roster snapshot exists for other schools.
- Actual gameplay/audio could not be played in this environment; verification was data-level, live-page inspection of faces, and automated tests.
- Deploy is pending push access.
