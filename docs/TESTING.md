# Testing procedures (historical audit notes)

Current entry point: see root `TESTING.md` and `AGENTS.md`. This file keeps the 2026-12-29 audit notes.

Updated: 2026-12-29

## Quick local checks

Node unit tests that do not need a built game:

```bash
node --test expansion/expansion.test.mjs \
  expansion/asset-packs.test.mjs \
  expansion/playbook-system.test.mjs \
  expansion/native-version.test.mjs \
  expansion/stats-voices.test.mjs \
  expansion/college-presentation.test.mjs \
  expansion/dynasty-rules.test.mjs \
  expansion/nfl-franchise.test.mjs \
  expansion/world-view.test.mjs \
  expansion/recruiting-central.test.mjs \
  expansion/career-settings.test.mjs \
  expansion/broadcast-event-data.test.mjs \
  expansion/historical-postseason.test.mjs \
  expansion/appearance.test.mjs \
  expansion/all-time-engine.test.mjs
```

All Node tests (expect 11 skips without a built game):

```bash
node --test expansion/*.test.mjs
```

Python importer and data tests:

```bash
for t in expansion/test-*.py; do python3 "$t" || exit 1; done
```

## Built-game checks

The full build is the `Build Retro Bowl Expansion` GitHub Actions job. It checks out upstream commit `8ebdbef6a03ec1cfa385483e28391208429b2c66`, applies patches, runs syntax checks, generates data, and runs loader/roster tests with `RBU_GAME_DIR`.

Local loader tests after a build:

```bash
RBU_GAME_DIR=site/retro-bowl-ultimate/game node --test expansion/coach-roster-preview.test.mjs
RBU_GAME_DIR=site/retro-bowl-ultimate/game node --test expansion/coach-tools.test.mjs
RBU_GAME_DIR=site/retro-bowl-ultimate/game node --test expansion/historical-loader.test.mjs
```

## Live deployment checks

1. Confirm `release.json` version equals the merged `main` commit.
2. Confirm the game page includes the expected expansion script tag.
3. Confirm each changed module returns HTTP 200 and contains the changed code.
4. Check the landing page release notes.
5. Open the live game in a browser when available and check the console.

`release.json` checks do not prove gameplay works. Record browser and manual tests separately.

## Audit run on 2026-12-29

- Node suites after the new regression test: 148 tests, 137 pass, 11 skip, 0 fail. Before it: 147 tests, 136 pass.
- Python suites: 5 scripts, all pass.
- Live checks before this batch: `release.json` matched `24afdba`, landing page loaded, sampled modules returned 200.
- Browser automation: unavailable. No E2E, screenshot, mobile or performance test completed.
- Manual playthroughs: not done in this audit.

## Minimum release-candidate manual checklist

- Start a new game, play a full game and confirm final whistle, stats and save reload.
- Test historical 2009 college start, conference maps and postseason rules.
- Advance Coach Mode through one offseason without a stuck calendar.
- Test Career Mode settings, one game and reload.
- Test broadcast package switch, commentary toggle and event feed with narrator audio on and off.
- Test Campus View and City View off by default and on at phone-size viewport.
- Check console errors, memory use and load time on a Chromebook-class device.
