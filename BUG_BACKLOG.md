# Bug backlog

Updated for the `0.18.1` mobile-announcement fix. Keep this list honest: mark an item fixed only when a test or live check proves it.

## Fixed in this batch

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
- **Live 0.18.1 check is partially done.** Confirmed build `2406B180`, changed broadcast module hash, and a browser check on the live page at 390×844 and 844×390 using a synthetic Simple-scorebug controller (replacement visible after polling, graphics-off hidden, Low Lag compact with no overflow). A full played touchdown drive in a real match and physical-device tests are still required.

## P2 — Moderate

- Browser speech support still limits spoken commentary when no speech synthesis voice exists. Event feed recording still works.
- X-Factor overlay and live penalties still need a full native browser checklist across desktop and mobile layouts.
- Full broadcast package coverage (every network, historical era and Historic Moment), commentary timing and audio initialization still need live checks.
- No full franchise/career/historical-season playthrough was completed in this batch.
- Historical rosters remain incomplete. No season is certified complete; keep preview labels and never invent missing players.

## P3 — Minor / verification gaps

- Tests needing `RBU_GAME_DIR` skip in plain local runs; the build workflow runs them.
- Performance on low-end phones and Chromebooks has not been measured.
- Some expansion dialogs have not been visually compared against native pixel screens on every viewport.
- Missing standalone broadcast packages and remaining roadmap systems are tracked in `MASTER_FEATURE_REGISTRY.md`, `DEVELOPMENT_ROADMAP.md` and `docs/KNOWN-ISSUES.md`.
