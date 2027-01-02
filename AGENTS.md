# Retro Bowl Expansion — permanent development rules

This file makes the project master prompt permanent for every coding agent and developer. Read it before changing code. New work must preserve the native GameMaker engine, existing saves, the pixel-art identity and one shared feature set for every supported device.

## Project facts

- Official repository: `https://github.com/drippz11/retro-bowl-expansion`
- Production site: `https://drippz11.github.io/retro-bowl-expansion/`
- Active branch and production branch: `main`
- Current release: `0.22.0` (set in `.github/workflows/pages.yml` and stamped into the built game).
- Expansion sources live in `expansion/`. The upstream game is fetched and patched by `.github/workflows/pages.yml`; do not replace the native engine.
- Live site checks and deployment proof are separate from unit tests. A green build is not proof that gameplay works.

## Non-negotiable rules

1. **One game, every device.** Never ship a watered-down mobile edition. Features must work on iPhone Safari and Chrome, Android browsers, tablets, Chromebooks, Windows, macOS and touchscreen laptops. Adapt layout, controls, resolution and performance only. Never silently disable a feature because a device is mobile.
2. **No fake completion.** Never call empty buttons, unused scripts, placeholder screens, hardcoded demos, disconnected modules, cosmetic abilities or static statistics complete.
3. **Fix the real source.** Inspect the active code and the built game first. Connect changes to the live engine, menus, events, saves and mobile layout. Keep existing saves and useful files intact.
4. **Authorized or original assets only.** Do not import assets with unclear licenses. Keep branding: `Retro Bowl Expansion` by `drippz11`.
5. **Preserve existing systems.** Do not remove saves, uniforms, rosters, leagues, presentation options, engine hooks or abilities to make a new feature easier.
6. **Write regression tests.** Add or update focused Node tests for changed logic and source patches. Wire new tests into `.github/workflows/expansion-tests.yml` and, when relevant, the build workflow. Run the smallest check that proves the change, then run broader checks only for real risk.
7. **Verify honestly.** State what you checked, what failed, what you did not check, and whether evidence came from source inspection, Node tests, emulation, automated browser tests or a physical device. Never report an unverified result as passing.
8. **Keep release delivery safe.** Commit only related files. Push to `main` only when requested or when completing a requested deployment. Wait for the official `Build Retro Bowl Expansion` workflow, then verify the deployed release/build, changed module, and live behavior. Never clear user saves to force an update.
9. **Offline and cached updates must keep working.** Cache-bust local scripts by content hash. Returning users should receive the new build on a normal reload, including from cached sessions.
10. **Ask only when blocked.** If a task needs a missing file, credential or data source, continue independent work and report the exact blocker.

## Architecture map

- `expansion/broadcast-presentation.js` — live result graphics and native match-message replacement.
- `expansion/broadcast-settings.js` — device-local broadcast options, including Low Lag.
- `expansion/player-stat-strip.js`, `expansion/patch-player-stat-strip.mjs` — HUD strips, native patch hooks, result-message suppression and foot markers.
- `expansion/stat-commentary.js`, `expansion/pregame.js` — dynamic names, scoring snapshots and pregame presentation.
- `expansion/classic-broadcast.js` — live network scorebugs and historical packages.
- `expansion/expansion-penalty-system.js`, `expansion/patch-live-penalties.mjs` — event-driven flags, play clock and enforcement.
- `expansion/expansion-player-abilities.js`, `expansion/expansion-xfactor-overlay.js` — ability effects and on-field markers/cards.
- `expansion/lineup-lab.js`, `expansion/nfl-franchise.js` — depth charts and franchise UI.
- `expansion/feature-hub.js` — expansion hub and device-local feature switches.
- `.github/workflows/pages.yml` — production build, stamping and GitHub Pages deployment.
- `.github/workflows/expansion-tests.yml` — Node and Python regression tests.

Use `document.getElementById`, DOM nodes and the existing `root` namespace. Avoid `eval`, `new Function` and inline HTML injection unless a patched native file already requires it and tests cover it.

## Start-of-task checklist

1. Read `AGENTS.md`, `PROJECT_PERFECTION_STATUS.md`, `FEATURE_MATRIX.md`, `MOBILE_PARITY.md`, `BUG_BACKLOG.md`, `TESTING.md` and `docs/KNOWN-ISSUES.md`.
2. Check `git status` and `git log -5 --oneline` before editing.
3. Find the active code path and confirm whether a module is actually loaded by the build. Search for the script name in `.github/workflows/pages.yml`.
4. Identify the narrowest fix that also works on small touchscreens and cached sessions.
5. Update tests and docs that would otherwise become false.

## Required verification by change type

- **Pure logic / parser / data:** `node --check` on changed sources and the focused `node --test` files.
- **Native patch:** syntax-check the patched native JavaScript in the build workflow. If the build needs upstream files, rely on the official workflow or reproduce the patch against a local mirror when available.
- **UI or HUD:** run a browser check at desktop and at least 390×844 portrait and 844×390 landscape. Check touch input, no overlaps, no horizontal overflow and safe areas. Preview/emulator is not a physical-device test.
- **Gameplay or broadcast:** verify the live deployed build, not only source code. Check core events: drive, touchdown, incomplete, interception, out of bounds, field goal, extra point, two-point conversion, penalties, X-Factor activation, pause/resume, save reload.
- **Deployment:** wait for the build/deploy run to succeed, verify `release.json` matches the pushed commit, verify script hashes changed, and check the live page.

## Required progress report

After each meaningful milestone report: discovered facts, root causes, what changed, what was connected, what was tested, what remains unverified, branch, commit SHA, deployment status and the platform matrix in `FEATURE_MATRIX.md`. Use statuses `✅ PASS`, `❌ FAIL`, `🟡 PARTIAL`, `⚠️ UNVERIFIED`; distinguish physical hardware, emulation, automated tests and source inspection.

## Release note format

Add a `CHANGELOG.md` entry and an `expansion/host.html` update section using:

```text
V0.X.Y
NEW FEATURES
GAMEPLAY IMPROVEMENTS
MOBILE IMPROVEMENTS
PRESENTATION IMPROVEMENTS
BUG FIXES
VERIFICATION
KNOWN ISSUES
NEXT UPDATE
```

Announce `DEPLOYED, GO TEST UPDATE✅` only after the production workflow succeeds and the live page is verified.

## Priority order

1. Outdated duplicate announcements / mobile bugs.
2. Complete device parity audit.
3. Superstar and X-Factor symbols, profiles and real gameplay effects.
4. Penalty flags, referee presentation, delay of game and play clock.
5. Connect disconnected or partial systems.
6. Broadcast, commentary, player recognition and controls.
7. Historical rosters, Historic Moments, Coach Mode and remaining roadmap.
8. Permanent automated browser/device parity tests and release protection.
9. Comprehensive gameplay testing, optimization and production verification.

See `PROJECT_PERFECTION_STATUS.md` for the 35-phase master checklist, `FEATURE_MATRIX.md` for platform status and `BUG_BACKLOG.md` for open gaps. Do not invent completion percentages.
