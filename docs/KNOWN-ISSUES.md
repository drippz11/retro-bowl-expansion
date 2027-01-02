# Known issues

Updated: 2027-01-02

## P2 — Moderate

- **Unsupported browser speech blocks spoken calls.** If the browser has no speech synthesis and no registered audio clip, calls cannot be spoken. The event feed still records commentary-backed events after the audit fix. Native recorded announcer audio may still play through native code.

## P3 — Minor and verification gaps

- **Tests that need a built game directory skip without `RBU_GAME_DIR`.** `coach-roster-preview.test.mjs`, `coach-tools.test.mjs`, `historical-loader.test.mjs` and other native-hook tests need `RBU_GAME_DIR`. The build workflow runs them, but plain local runs skip them.
- **X-Factor overlay and live penalties still need native browser checks.** Unit and source tests pass; a live match has not verified every visual, timing and penalty path. CPU offense live flags and grounding decisions are covered by Node VM tests but a real CPU offense play has not yet been driven in the deployed browser.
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

- V0.22.0: live-ball officiating now applies to CPU offense plays, including grounding. CPU offense grounding throws the on-field flag and enters the shared dead-ball decision path: the human defense can accept or decline from either team side, accepting enforces 10 yards or half distance with loss of down (fourth down turns over on downs at the enforcement spot), and declining keeps the play. Human offense grounding still auto-enforces and keeps its flag through the penalty card. CPU offense OPI, illegal forward pass and ineligible downfield flags reach the human defense; human-defense DPI/roughing the passer on a CPU possession are challenge-only with CPU acceptance. Local `penalty-enforcement.test.mjs` passed 59/1 skip and `rules-realism.test.mjs` + `gameplay-integration.test.mjs` passed 28/1 skip; one audit fix kept the grounding flag painted alongside the prompt. Deployment and live CPU offense browser check pending.
- V0.21.0: penalties are evidence-gated and calibrated to real rates (2025 NFL 12.7 accepted penalties/game, 2024 NCAA FBS 11.91/game). Legal motion/shift, static tight coverage, normal blocks, normal tackles, pressure without contact and clean kicks/returns no longer produce phantom flags; pre-snap flags require real alignment/movement; auto rules era uses the real calendar year. Unobservable rare fouls (face mask, horse collar, targeting, tripping, chop block, blindside block, leaping, fair catch interference, USC and similar) remain manual only because the native animation does not expose evidence. Deployment 0.21.0 (final build `B8372203`, code commit `b8372203`; earlier verified build `611C7922`) passed both workflows. Live browser automation confirmed the new rates/tags, default frequency 15 and real risk weights 0.65 delay-of-game / 2.40 false start; earlier build check reached a real native pre-snap formation with no phantom flag over 3.5 seconds. A full played live snap, live special-teams contact evidence, a full-game native penalty count, mobile viewport and physical-device checks remain pending.
- V0.20.0: historical college opening rosters now support Coach Mode start years 1998–2025 (1998–2008 official school archives, 16–27 complete schools per year; 2009–2025 existing previews), and every year 1998–2025 has a sourced historical college draft class (28 classes, 185,665 upperclassmen, minimum 807 players) merged into the NFL draft board by calendar class year with `COLLEGE YEAR YYYY CLASS` / `YYYY CLASS` labels. Local Node/Python/data checks pass; live 0.20.0 browser check (final build `BEC0F629`) verified the 1998–2025 picker, 2002 preload and the `COLLEGE YEAR 2002 CLASS · 260 PROSPECTS` / `2002 CLASS` board with a position-balanced 260-player mix, provenance footer and real players. A full played 2002 season, 2003 board after advance, save reload and physical-device tests remain pending. 2009–2012 class years are appearance-inferred; ratings and ages are estimates; notable real players can fall outside the 260-player cut; no season is certified complete.
- V0.19.0: Stadium Builder is now save-backed and connected to Coach Mode wallets and the real field switcher; native stadium picker restored; old stadium polling removed. Live 0.19.0 build `BA42AE6F` verified the dialog, pricing, preview paint, mock save and tile canvas; real played game/save reload still pending.
- V0.19.0: old-save compaction, duplicate localStorage cleanup, bounded badge canvases and bounded/clearable stadium tile cache. Node tests cover the bounds; physical-device memory/FPS remains unmeasured.
- V0.19.0: portrait main-menu clipping and Coach Mode header/title overlap fix. Live 0.19.0 browser checks passed for the main menu at five viewports; Coach header on a real save still pending.
- Obsolete native result announcements (`TOUCHDOWN!!!`, `INCOMPLETE`, `OUT OF BOUNDS`, `INTERCEPTION`, `IT'S GOOD`) returned in Simple scorebug mode because `RBCScorebug.inspect().game` was null, and returned when Low Lag or scoring graphics off disabled the replacement. Fixed in `broadcast-presentation.js` / `broadcast-settings.js`; see `BUG_BACKLOG.md` and `expansion/mobile-announcements.test.mjs`.
- Unused disconnected `expansion/touchdown-presentation.js` old full-screen overlay removed.
- Event feed dropped events when `speechSynthesis` was absent. Fixed in `stat-commentary.js` and covered by a new test in `broadcast-event-data.test.mjs`.
- Event recording now runs even when commentary audio is off: the native commentary patch calls `nativeCall` with `audioOn` before its enabled check, and `broadcast-event-data.test.mjs` covers the record-only path.
- Commentary speech now normalizes suffixes, initials, `St.`/`Mt.`/`Ft.`, `vs.` and football abbreviations for the voice only. Covered in `stats-voices.test.mjs`.
- Historic Moments exact state injection is implemented and tested in `historical-moments.test.mjs`; stale notes calling it blocked were corrected in `docs/CURRENT_TASK.md`.
