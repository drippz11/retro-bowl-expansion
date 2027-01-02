# Feature matrix

Permanent status register for Retro Bowl Expansion. Detailed catalogs remain in `MASTER_FEATURE_REGISTRY.md` and `DEVELOPMENT_ROADMAP.md`; this file gives the required implementation status and separated platform evidence. Never invent percentages. A feature is only `Fully implemented and verified` when tests and real live gameplay/device evidence exist for the listed platform.

Status labels: `Fully implemented and verified`, `Implemented but unverified`, `Partially implemented`, `Implemented but disconnected`, `Broken`, `Missing`, `Planned`.

## Implementation status

| Feature | Status | Current evidence / gap |
| --- | --- | --- |
| Native engine, saves and pixel identity preserved | Fully implemented and verified | Existing engine patched by production workflow; saves untouched. |
| Mobile/desktop announcement replacement | Partially implemented | Root cause fixed with controller fallback and Low Lag/off handling; 3 focused Node tests pass; live 0.18.1 browser check passed at 390×844 and 844×390 with a synthetic controller; full played match still unverified. |
| Obsolete `TOUCHDOWN!` overlay removal | Fully implemented and verified | Unused `expansion/touchdown-presentation.js` removed; no build reference. |
| Broadcast result graphics and network scorebugs | Partially implemented | Modern and classic packages render in Node tests; full package/browser checklist incomplete. |
| Pregame introductions, featured players and lineups | Partially implemented | Pregame and verified stat selection tested; some historical and package flows still need live checks. |
| Dynamic commentary and player recognition | Partially implemented | Stat commentary and name/pronunciation tests pass; browser speech support varies and mobile audio needs checks. |
| Stadium crowd atmosphere | Partially implemented | Synthesized crowd model tested; physical-device audio and full-game checks incomplete. |
| Superstar and X-Factor field markers/cards | Implemented but unverified | Overlay/ability tests cover anchoring, snap hiding, Vision and roster-star suppression; native browser checklist still open. |
| Ability gameplay effects and editor | Implemented but unverified | Modifier hooks and tests exist; full live verification across positions and modes incomplete. |
| Penalty flags, referee presentation and play clock | Partially implemented | V0.22.0: CPU offense live flags/enforcement now cover holding, OPI, illegal forward pass, ineligible downfield and grounding; grounding paints its flag and gives the human defense accept/decline on both team sides (fourth-down turnover on downs), while human offense grounding stays auto-enforced; human-defense DPI/RTP on a CPU possession are challenge-only with CPU acceptance. Local penalty/rules tests pass (59/1 skip and 28/1 skip). Live 0.21.0 build `B8372203` browser check loaded real rates/rules and updated risk weights; a full native CPU offense live play, full-game penalty count, mobile/physical-device checks remain pending; fouls without native animation evidence stay manual. |
| HUD layout, stat strip and Change Play placement | Implemented but unverified | HUD tests pass; 390×844 / 844×390 visual checks still needed for latest changes. |
| Lineup Lab / depth charts | Verified on live desktop browser | Live desktop rendered real rosters/portraits with no card overlaps; mobile emulation checked earlier; physical phone/tablet unverified. |
| Playbook, situational play calling and custom plays | Partially implemented | Playbook/designer tests exist; full route editor/mobile drawing and in-game play checks incomplete. |
| Practice Mode | Partially implemented | Exhibition-based sandbox and controls exist; indoor facility and full scenario checks incomplete. |
| Historic Moments auto-injection | Partially implemented | 14 curated moments inject teams/state where data exists; some roster and exact-state gaps remain. |
| Historical NFL seasons 2002–2026 | Partially implemented | nflverse/fbgm pipeline exists; completeness and franchise playthroughs not fully verified. |
| Historical college seasons and conferences | Partially implemented | 1998–2025 opening roster previews now cover 1998–2008 (16–27 complete schools per year) plus 2009+ archive data; no season certified complete. |
| Historical Coach Mode draft classes (1998–2025) | Implemented but unverified | 28 sourced classes (185,665 upperclassmen) built from official school archives, NCAA history and CFBD; runtime overlay, dedupe, position-balanced 260-player board, provenance footer, board labels and preload tested in Node/Python. Live 0.20.0 browser check (final build `BEC0F629`) showed 1998–2025 picker years, a 2002 Coach start with auto-loaded class, and the live board `2002 CLASS` / `COLLEGE YEAR 2002 CLASS · 260 PROSPECTS` / `SOURCED ROSTERS · ESTIMATED RATINGS · PARTIAL COVERAGE` with balanced positions and real players; 2009–2012 class years are appearance-inferred. Full played season, 2003 board after advance, save reload and physical devices pending. |
| Coach Mode / dynasty / staff | Partially implemented | Multiple subsystems and tests exist; connected full-season playthrough incomplete. |
| Coach Mode Stadium Builder (college + NFL) | Implemented but unverified | Save-backed builder, real CC wallets, field tile patch, dome roof hook, 7 Node tests and live 0.19.0 synthetic browser checks (dialog, pricing, painted tile, mock save); real played home game and save reload pending. |
| Old-save compaction and weak-device memory bounds | Implemented but unverified | Lineup/stadium compaction, duplicate localStorage cleanup, badge cap and tile cache bounds tested in Node; live page loaded 0.19.0; no physical-device memory trace or FPS measurement. |
| Hub menu portrait fit and header title overlap fix | Implemented but unverified | Portrait CSS rule and zero-min Coach header tracks; live 0.19.0 browser checks passed at 390×844/320×568/768×1024/844×390/1366×768 with no menu overlap or clipping; Coach header live flow still needs a real save check. |
| Recruiting, transfer portal and signing day | Partially implemented | Recruiting/portal modules and tests exist; full CPU and UI verification incomplete. |
| NFL front office, contracts, draft war room | Partially implemented | Native-backed mechanisms tested in unit/simulation; live flow checks incomplete. |
| Campus View and City View | Partially implemented | Optional registry and buildings exist; not every location connected and visual/device checks incomplete. |
| Trophy Room, Hall of Fame, records and stats | Partially implemented | Some modules/trophy views exist; global sortable stats and complete history links incomplete. |
| Career Mode (high school → college → pro) | Partially implemented | Career settings/journey exist; full multi-level progression incomplete. |
| CFL / UFL leagues and rules | Partially implemented | Modules/logos/scorebars exist; authentic CFL field/rules verification incomplete. |
| Broadcast settings and Low Lag | Implemented but unverified | Settings tested; low-lag keeps compact scoring strap; live 0.18.1 check pending. |
| Save management and release stamping | Fully implemented and verified | Saves preserved; hashed assets/version stamping in workflow; release verification recorded after deploy. |
| Physical-device acceptance matrix | Missing | No physical iPhone/Android/tablet/Chromebook pass recorded for latest build. |
| Automated browser/device parity CI | Missing | Next step: Playwright/Chromium/WebKit/Firefox smoke tests for viewports, touch, saves and core gameplay. |
| Dead local-only feature shells | Partially implemented | 2026-01-02: removed 43 unreferenced `Data only` shells (1,445 lines) from the repo and build; `tools/check-expansion-runtime.mjs` guard added. Larger zero-caller modules (finances, draft war room, development, etc.) still need dependency review or wiring. |

## Platform verification matrix

Use `✅ PASS`, `❌ FAIL`, `🟡 PARTIAL`, `⚠️ UNVERIFIED`. Browser emulation and automated tests are not physical-device passes.

| Feature / flow | iOS | Android | Tablet | Chromebook | Desktop |
| --- | --- | --- | --- | --- | --- |
| Page load, branding and build stamp | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | 🟡 PARTIAL (browser check on latest pre-0.18.1 build) |
| Touch controls and HUD layout | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | 🟡 PARTIAL (emulated checks only) |
| Broadcast result messages / no old banners | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | 🟡 PARTIAL (unit tests pass; live 0.18.1 synthetic Simple-mode browser check passed) |
| Core gameplay events and penalties | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | 🟡 PARTIAL (V0.22.0 Node tests cover CPU offense live flags/enforcement and grounding decisions; full live CPU offense play and full-game penalty count incomplete) |
| Save/load and cached-session update | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | 🟡 PARTIAL (workflow hashing + earlier live checks) |
| Lineup Lab | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | ✅ PASS (live desktop browser; earlier emulated mobile layout) |
| Coach Mode Stadium Builder | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | 🟡 PARTIAL (Node tests + live 0.19.0 synthetic builder/tile check; played game pending) |
| Old-save compaction / weak-device memory bounds | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | 🟡 PARTIAL (Node tests; live 0.19.0 load; no memory/FPS measurement) |
| Hub menu portrait layout / header title | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | 🟡 PARTIAL (live 0.19.0 browser check at 5 viewports: no menu overlap/clipping) |
| Practice Mode | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | 🟡 PARTIAL (source/unit checks) |
| Historical seasons / Historic Moments | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | 🟡 PARTIAL (unit/data checks; live flows incomplete) |
| Historical college draft classes / 2002 Coach Mode board | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | ⚠️ UNVERIFIED | 🟡 PARTIAL (live 0.20.0 browser check: picker years 1998–2025, 2002 preload and 260-prospect `2002 CLASS` board; no played season/save reload) |


Update these cells only with new evidence and name the platform/browser/engine used.
