# Known issues

Updated: 2026-12-29

## P2 — Moderate

- **Broadcast event feed needs narrator audio on.** Full event recording is called from `stat-commentary.js` `nativeCall`, which native commentary only calls after its narrator enabled check. The feed can miss events when narrator audio is off. The event observer still runs separately. Fix: add a silent record-only path from the native commentary patch.
- **Unsupported browser speech blocks spoken calls.** If the browser has no speech synthesis and no registered audio clip, calls cannot be spoken. The event feed still records commentary-backed events after the audit fix. Native recorded announcer audio may still play through native code.

## P3 — Minor and verification gaps

- **Eleven tests skip without a built game directory.** `coach-roster-preview.test.mjs`, `coach-tools.test.mjs` and `historical-loader.test.mjs` need `RBU_GAME_DIR`. The build workflow runs them, but plain local runs skip them.
- **No browser E2E results in this audit.** The cloud browser was unavailable. Menus, touch controls, mobile layout, reload persistence and performance traces were not checked.
- **No full franchise or career playthrough was done in this audit.** Season rollover, historical 2009 rules, recruiting classes and long-run simulation remain unverified by direct play.
- **Historical roster coverage is incomplete.** No season is certified complete. Rosters keep preview labels. Six official D-II school-seasons miss a P or K in the generated coverage report. See `HISTORICAL-DATA-COVERAGE.md`.
- **Missing broadcast packages.** Stand-alone SEC Network, Big Ten Network, ACC Network, Mountain West and NFHS packages are not built.
- **Missing expansion systems.** Full gameplay sliders, Film Room, optional player home, Stats Central menu, deep historical rules UI, practice mode from the main menu and long-run simulation tooling are not complete.
- **Generated coverage numbers need a fresh build.** `historical-status.json` and `historical-coverage.html` counts come from the build workflow, not a fresh audit run.

## P4 — Polish

- Contrast, spacing, animation timing and visual hierarchy were not reviewed in a browser.
- Some expansion dialogs use styled HTML dialogs with the pixel font. They match the project pattern but were not visually compared against native screens.
- Performance on Chromebooks and low-end phones was not measured.

## Fixed in this batch

- Event feed dropped events when `speechSynthesis` was absent. Fixed in `stat-commentary.js` and covered by a new test in `broadcast-event-data.test.mjs`.
