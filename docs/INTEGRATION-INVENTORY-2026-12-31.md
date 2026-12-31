# Integration inventory — 2026-12-31

Snapshot: `main` after local commit `ab24fba` and merge commit `ba767f3` (merges `origin/main` through `a47bb96`). Release: `0.15.0`.

## 1. Upload discovery

The workspace and `origin/main` tree were checked before this batch.

| Check | Result |
| --- | --- |
| New commentary audio (`mp3`, `wav`, `ogg`) | None found |
| New images (`png`, `jpg`, other raster art) | None found |
| Game packs (`.rbcpack`, archives) | Only the existing `century-of-college-football-main.zip` is present |
| Tracked size | About 7.7 MB, 338 files before this document |
| Exact duplicate files by SHA-256 | 0 duplicate groups |
| Generated artifacts | Removed untracked `expansion/__pycache__/` |
| `origin/main` ahead of local `main` | 6 commits, merged without conflicts |

No new uploaded commentary or game-pack files exist in this chat to integrate. The repository already contains the earlier community uploads; this batch keeps them and strengthens the existing systems instead of inventing assets.

## 2. Reference and quarantine decisions

| Item | Decision | Reason |
| --- | --- | --- |
| `century-of-college-football-main.zip` | Retained | Existing build input; license and contents are documented in `docs/asset-pack-sources.md` |
| Vitrilx commit `d93af85` `.rbcpack` files | Not imported; quarantined in reference history | Opaque binary packs with no identified license or editable source |
| Previously removed Madden ability demos | Not restored | No license; duplicate state and UI; current ability owner is `expansion/ability-registry.js` and `expansion/expansion-player-abilities.js` |
| `RBC Remake` offline ZIP | Still missing | Mentioned as blocked in `PROJECT_PERFECTION.md` M1; cannot inspect what is absent |
| Engine identity | Preserved | Native GameMaker HTML5 game is not replaced; changes use existing patches and expansion modules |

## 3. Implemented in V0.15.0 (this chat)

| File(s) | What it does | Status |
| --- | --- | --- |
| `expansion/stat-commentary.js` | Speech-only pronunciation normalization for suffixes, initials, `St.`/`Mt.`/`Ft.`, `vs.` and football abbreviations; existing two-voice booth, player recognition, event feed and follow-ups remain | Implemented; unit-tested in `expansion/stats-voices.test.mjs` |
| `expansion/expansion-xfactor-overlay.js` | Live offense/defense X-Factor cards, emblems, portraits, field rings, connector lines and hold-to-view X-Factor Vision; native skin-tone order fixed | Implemented; 16 tests in `expansion/tests/xfactor-overlay.test.mjs`; built browser check for the latest overlay still open |
| `expansion/expansion-player-abilities.js` | Match-owned five X-Factor roles with real gameplay modifiers and EDGE stop progress | Unit and native-hook tests pass |
| `expansion/expansion-penalty-system.js`, `expansion/patch-live-penalties.mjs`, related penalty files | CPU-possession and live special-teams follow-through, offsetting fouls, stat/clock/score restoration, league and era rules | Unit tests pass; native browser penalty checklist still open |
| `expansion/patch-longer-quarters.mjs` | Quarter lengths 1, 2, 3, 5, 7, 10, 12 and 15 minutes | Unit-tested; built-game quarter cycle was checked in an earlier batch; full 15-minute match not played |
| `expansion/patch-qwerty-name.mjs`, `expansion/patch-utils.mjs` | QWERTY HTML name entry and native on-screen keyboard layout | Unit-tested; built-game HTML name screen checked earlier; native keyboard source-checked only |
| `.github/workflows/pages.yml`, `expansion/host.html`, `CHANGELOG.md` | Release `0.15.0`, build checks and in-game update notes | Updated |
| `docs/INTEGRATION-INVENTORY-2026-12-31.md` | This inventory | Added |

## 4. Merged from `origin/main` (preserved)

The local baseline was committed first (`ab24fba`), then `origin/main` was merged at `ba767f3`. The following newer upstream work is kept:

| Commit | Change | Files touched |
| --- | --- | --- |
| `76efa94` | Local custom league seasons, year-based logos, drive challenges, Low Effects | `expansion/broadcast-presentation.js`, `expansion/community-update.test.mjs`, `expansion/exhibition-year-ui.js`, `expansion/expansion-league-creator.js`, `expansion/feature-hub.js`, `expansion/historical-moments.js` |
| `6920f47` | College GameDay in Coach Mode; X-Factors in roster picker, HUD and field markers | `expansion/ability-editor.js`, `expansion/coach-dashboard.js`, `expansion/coach-dashboard.test.mjs`, `expansion/expansion-college-gameday.js`, `expansion/feature-hub.js`, `expansion/patch-player-stat-strip.mjs`, `expansion/player-stat-strip.js`, `expansion/tests/ability-system.test.mjs`, `expansion/uploads-integration.test.mjs` |
| `78f2ec3` | Pages notes for GameDay, X-Factors and community update | `expansion/host.html` |
| `c7cb8d4` | Practice launch readiness and stranded Historic Moments recovery | `expansion/community-update.test.mjs`, `expansion/feature-hub.js`, `expansion/host.html`, `expansion/practice-mode.js` |
| `28f6fca` | Unavailable Exhibition warning during Practice retry | `expansion/practice-mode.js` |
| `a47bb96` | Opt-in RBE Assistant for Discord forum intake and weekly drafts | `tools/rbe-assistant/*`, `.github/workflows/rbe-assistant.yml` |

Overlaps in `expansion/patch-player-stat-strip.mjs` and `expansion/tests/ability-system.test.mjs` merged cleanly. Both local overlay suppression and the remote X-Factor roster, HUD and marker behavior remain.

## 5. Retained existing systems

- **Commentary:** `expansion/stat-commentary.js` remains the live spoke-word owner; `expansion/patch-commentary.mjs`, `expansion/broadcast-event-data.js`, `expansion/pregame.js` and `expansion/expansion-commentary-director.js` stay in their existing roles.
- **Broadcast:** `expansion/broadcast-presentation.js`, `expansion/classic-broadcast.js`, `expansion/broadcast-settings.js`, `expansion/pregame.js` and `expansion/expansion-college-gameday.js` remain the presentation owners.
- **Historic Moments:** `expansion/historical-moments.js` and `expansion/exhibition-year-ui.js` already inject teams, verified rosters, score, quarter, clock, down, distance, field position, possession, timeouts and phase. The 14 curated moments and eight drive challenges use this path. Do not rebuild it as a second system.
- **Rosters and history:** `expansion/data/college-moment-rosters.json`, `expansion/official-college-rosters.json`, `expansion/data/nfl-era-schedules.json`, `expansion/data/nfl-era-drafts.json`, the nflverse/fbgm import scripts and generated built-game files stay as the single data pipeline.
- **Persistence:** native Career/Coach saves and the existing local-storage keys are unchanged by this batch.

## 6. Replaced or removed

- No existing feature file was replaced or deleted in this batch.
- One generated cache directory, `expansion/__pycache__/`, was removed from the working tree. It is not tracked and the Python importer recreates it when needed.
- The old unreleased changelog headings were consolidated under `V0.15.0`.

## 7. Verification and remaining gaps

| Check | Result |
| --- | --- |
| Focused merged tests (X-Factor overlay, abilities, longer quarters, QWERTY names, penalties, community update, broadcast events, pregame/voices) | 91 pass, 1 skipped before the pronunciation test; 19 pass in the commentary/broadcast recheck including the expanded normalization test |
| Full Node test run before the V0.15.0 edits | 432 pass, 17 skipped, 0 fail across 449 tests |
| Full Node test run after V0.15.0 edits | 433 pass, 17 skipped, 0 fail across 450 tests |
| Live browser gameplay | Not verified in this batch: X-Factor overlay during a match, penalty checklist, commentary audio timing, mobile/Chromebook controls |
| GitHub Pages deploy | Not verified yet |

Remaining blockers and backlog:

1. No newly uploaded commentary recordings, game packs or UI art exist to integrate.
2. 268 named players in 14 college teams still lack a roster `Tone`; the available older roster file has only 84 exact matches and some placeholder values, so guessing is not allowed.
3. X-Factor overlay skin tones still use generated pixel portraits, not real face scans.
4. Complete historical seasons, conferences, stadiums, uniforms and network-specific presentation for every league remain incomplete.
5. Live gameplay verification for penalties, Historic Moments, commentary timing, broadcast graphics and low-end Chromebook performance is still required.
6. The Vitrilx `.rbcpack` reference stays unimported until its format and license are clear.
