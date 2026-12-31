# DEVELOPMENT_TRACKER.md

Last updated: 2026-12-29

## Status legend
NOT STARTED / IN PROGRESS / IMPLEMENTED / TESTED / DEPLOYED / BLOCKED

## Features

| Feature | Phase | Status | Notes |
|---|---|---|---|
| Audit previous fixes (kickers at QB, transfer schedules, duplicate cards, roster order, fight songs) | A | NOT STARTED | No browser automation available; manual verification pending |
| Football Eras, Playbook Designer, Community Hub share codes and Game Studio posters | V0.14.0 | TESTED | 12 new long-game tests; local browser check of all four overlays and PNG export; full historical saves, route designer, online hub and gameplay capture still pending |
| Player identity, 101 abilities, six Gamebreakers and native ability hooks | V0.13.0 | TESTED | 11 new ability-system tests, 101/101 baseline comparisons, existing ability tests pass; live browser check and remaining mega-update systems pending |
| Campus View navigation + building registry | B | DEPLOYED | Commit a76f5dd |
| Practice Mode foundation (exhibition-based) | C | DEPLOYED | Commit a2abe86; custom scenario injection not wired |
| Indoor practice facility (pixel art) | C | NOT STARTED | Needs engine/asset work |
| Historic Moments data + UI | B | IMPLEMENTED | Catalog and validation done; 9 scenarios; auto setup stores scenario and applies teams/season in exhibition where roster data exists |
| Historic Moments exact scenario injection | B | BLOCKED | Native exhibition controller property names and lifecycle hooks are not available in this repository; cannot reliably set score, clock, down, distance, field position. Auto setup now covers teams and season only; target state is shown in the preview bar. |
| Historical NFL seasons 2002-2025 | B | DEPLOYED | nflverse weekly roster import generates expansion-nfl-roster-index.js in CI; 24 seasons, 32 clubs each |
| Historical college seasons | B | IN PROGRESS | 1998 research exists |
| League rules selection | B | IMPLEMENTED | Coach Mode setup screen exists |
| In-game playbook | C | NOT STARTED | |
| Custom play creator | C | NOT STARTED | |
| QB movement / throwing on run | C | NOT STARTED | |
| Expanded strategy / true Coach Mode | C | NOT STARTED | |
| Interactive World View (Madden Wii style) | D | IN PROGRESS | Registry + 5 campus buildings; more buildings planned |
| Stadium game-preview panel | D | DEPLOYED | Commit bef7b0e; dismissible panel in exhibition room |
| Stadium economy / facilities | D | NOT STARTED | |
| CPU organization management | D | NOT STARTED | |
| Coaching staffs / carousel | E | IMPLEMENTED | V0.12.0 `expansion/coaching-staff.js`: native-backed coordinators, recruiting coordinator, position coaches, regional scouts, contracts, salaries, development, promotions, firings, retirements, extensions, coaching trees |
| Depth charts / position battles | E | NOT STARTED | |
| Player morale / personalities | E | NOT STARTED | |
| Film room | E | NOT STARTED | |
| Spring games / training camp | E | NOT STARTED | |
| Recruiting overhaul | F | NOT STARTED | |
| National Signing Day | F | NOT STARTED | |
| Transfer portal | F | NOT STARTED | |
| NFL Draft War Room | F | NOT STARTED | |
| Professional roster management | F | NOT STARTED | |
| Unified football universe | G | NOT STARTED | |
| Career Mode expansion | G | NOT STARTED | |
| High school football | G | NOT STARTED | |
| UFL / CFL | G | NOT STARTED | |
| Storyline Central / media | H | NOT STARTED | |
| College GameDay | H | NOT STARTED | |
| Professional weekly coverage | H | NOT STARTED | |
| Press conferences | H | NOT STARTED | |
| Trophy Room | I | DEPLOYED | Commit 5775816; reads scenario completions + local championship log |
| Hall of Fame | I | NOT STARTED | |
| Instant Classics | I | NOT STARTED | |
| Personal Historic Moments | I | NOT STARTED | |
| Stats Central | I | NOT STARTED | |
| Broadcast networks / scorebugs | J | IN PROGRESS | Broadcast settings exist |
| Commentary | J | IN PROGRESS | Stat commentary exists |
| Stadium atmosphere | J | IN PROGRESS | |
| Replay presentation | J | NOT STARTED | |
| Main menu branding | K | IMPLEMENTED | |
| Options redesign | K | IN PROGRESS | |
| Customization | K | NOT STARTED | |
| Save management | K | NOT STARTED | |
| Credits / community | K | IMPLEMENTED | |
| Menu music (postponed) | K | NOT STARTED | Per roadmap, postponed to V0.7.3 |
| Performance / QA | L | NOT STARTED | No browser automation |

## Bug backlog
- Color Rush / alternate crowd colors revert (A3)
- Player card GPA vs overall mismatch (A3)
- Overlapping pause menu options (A3)
- Historical player face duplication (A3)
- Incorrect player-name commentary (A3)
- Interceptions commentary (A3)
- Incorrect network scorebugs (A3)
- Incorrect historical conference memberships (A3)
- Broken historical scenario loading (A3) — partially: scenario injection blocked
- Loading failures (A3)
- GitHub Pages workflow (M3) — currently passing

## Blockers
- No browser automation / E2E available.
- 11 loader tests skip without RBU_GAME_DIR.
- Exact scenario injection needs native engine property reference.
- 800 NFL historical datasets need data pipeline work.
