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

- **Node tests:** `node --test expansion/mobile-announcements.test.mjs expansion/expansion.test.mjs expansion/community-fixes.test.mjs` — 92 tests, 91 pass, 1 failure found and fixed in the new test helper, then the new 3-test suite passed 3/3.
- **Syntax:** `node --check expansion/broadcast-presentation.js` and `node --check expansion/broadcast-settings.js` passed.
- **Deployment:** `Build Retro Bowl Expansion` and `Expansion regression tests` passed for commit `2406b18`; live `release.json` shows release `0.18.1` and build `2406B180`.
- **Browser/live:** verified the deployed `0.18.1` page in a browser at 390×844 and 844×390 using a synthetic Simple-scorebug controller. `nativeAnnouncement` returned true, the replacement stayed visible after a 450 ms polling delay, graphics-off hid the layer, and Low Lag showed a 312 px / 420 px compact strap with no horizontal overflow. This was not a full played touchdown drive.
- **Physical devices:** not tested in this batch. Treat phone/tablet/Chromebook behavior as unverified.
