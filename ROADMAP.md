# Retro Bowl Expansion roadmap and status

Updated: 2026-12-29

The permanent full roadmap with dependencies, testing requirements and remaining work is [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md).

This file tracks the master roadmap status. Status values: Not started, Researching, In progress, Implemented, Tested, Deployed, Blocked.

| Area | Status | Notes |
| --- | --- | --- |
| Stability, workflows, saves | Deployed | Both workflows pass; native engine, saves, pixel art preserved. |
| Master team database | Deployed | 756 permanent team IDs from native Teams_CO, 1998–2026 conference archive and 32 NFL clubs; historical names, year conference/division, active seasons and null unknown fields. Historical-only programs listed but not playable. D3/NAIA/JUCO/AFL/AAFC architecture ready. |
| Historical NFL rosters | Deployed | 2002–2025 complete (32 clubs); 1998–2001 blocked by 30/31-club league sizes and weekly roster start year. |
| Historical NCAA FBS rosters | In progress | 2009–2012 partial; 2013–2025 128–138 schools; 2004–2008 blocked on missing positions. |
| Historical NCAA FCS rosters | In progress | 70–105 schools 2013–2024; 125 in 2025; 2009–2012 not in bulk source. |
| Historical NCAA Division II rosters | In progress | 2025 has 113 schools; official school archives add 23 schools for 2006–2025, including 11 new DII archives added in roster batch 2 (164 school-seasons, 18,519 players; cache total 336 school-seasons, 37,793 players). Not all 160 schools are covered. Registry lists 190 D2 programs including historical-only. |
| Ultimate College Dynasty and Recruiting | In progress | First batch: `expansion/recruiting-central.js` pixel Recruiting Central reads the shared native recruiting pool. Adds Board, National, States, Positions, Rankings, Needs, Visits and Portal tabs, filters, state map, uncertainty estimates and native action screen shortcuts. No fake pool or duplicate roster writes. Remaining 44-part assignment tracked in `DEVELOPMENT_ROADMAP.md` section 11. |
| Ultimate Career & Superstar Mode | In progress | Batch 1: `expansion/career-settings.js` adds six Career presets and real tuning controls for development, injuries, coach trust, recruiting, activity cost, media, NIL and events. Native Career Mode already covers most career stages. Remaining expansion gaps tracked in `DEVELOPMENT_ROADMAP.md` section 14. |
| Advanced Football Intelligence | In progress | Batch 1: expanded CPU coaching philosophies to 10 offense and 8 defense schemes in `expansion/playbook-system.js`; added real situational calls for two-minute, four-minute, red zone, goal line, fourth down, overtime, hail Mary and two-point tries. Remaining 17-part assignment tracked in `DEVELOPMENT_ROADMAP.md` section 13. |
| Complete Football Broadcast Experience | In progress | First batch: `expansion/broadcast-event-data.js` live event log, player-safe event records, live in-game stat lines, replay candidates, duplicate merge and penalty/blocked-kick/fumble-recovery support. Wired into broadcast graphics and commentary. Remaining 25-part assignment tracked in `DEVELOPMENT_ROADMAP.md` section 12. |
| Historical Coach Mode rosters | In progress | College opening rosters load for 2009–2025. Historical college Coach Mode overtime and CFP field size (4 teams 2014–2023, 12 teams 2024+) follow the season year. BCS bowl selection and other adapters are still pending. Label stays ROSTER PREVIEW until rosters and other adapters are complete. |
| Player appearance system | In progress | ID-based persistent registry, distinct faces, overrides, audit (PR #20). Build dashboard reports 101,712 generic fallbacks, 0 verified and 0 approximate portraits, 0 duplicate warnings. Photo references, appearance editor UI and equipment not built. |
| All-time teams | Implemented | Automated engine builds 24-player lineups for 410 of 459 playable teams (378 college, 32 NFL) using only verified historical players; 1,640 method lineups across best-season, best-career, era-adjusted-greatest and custom. 49 playable college teams lack verified roster data and stay unavailable. Exhibition picker exposes all four methods and custom slot editor. Verified stats/awards are absent, so rationale states rating estimates; no fictional substitutes. |
| Football Eras / yearly rules | In progress | Year profiles for 1998–2026 in `coach-eras.js` include overtime, FBS bowl/playoff format, FCS and Division II playoff field metadata. NFL overtime, historical college Coach Mode overtime and 2014+ CFP field adapters are live. BCS bowl selection, recruiting, NIL, portal, calendar and realignment adapters not built. |
| Branding | Deployed | In-game title, welcome, credits and menu branding use Retro Bowl Expansion. |
| Commissioner Mode / custom conferences | In progress | Manual conference move queue in Custom Rules; full Commissioner Mode not built. |
| Ultimate NFL Franchise / GM / Owner | In progress | First batch: `expansion/nfl-franchise.js` adds 8 roles, 8 presets, 13 delegation duties, real cap/contract/depth/schedule/standings views and pixel Franchise Central in active NFL Coach Mode. Full 51-part assignment tracked in `DEVELOPMENT_ROADMAP.md` section 8. |
| Living Campus View / NFL City View | In progress | First batch: `expansion/world-view.js` optional OFF-by-default pixel canvas Campus and City worlds, 7 college and 6 NFL presets, 19 campus and 18 city buildings, existing-menu shortcuts, move/rotate/undo/redo/reset, weather/day-night overlays, minimap, saved settings, native NFL facility upgrades. Full 46-part assignment tracked in `DEVELOPMENT_ROADMAP.md` section 9. |
| Stats Central | Not started | Requires every-player statistics, sorting, filters and profiles. |
| League rosters and depth charts | In progress | Historical lineups exist; master team registry and historical coverage dashboard added. Full league roster browser and depth charts not built. |
| Franchise and Dynasty, draft, career, presentation, social, awards, stadiums, weather, finances | In progress / Not started | Earlier broadcast, commentary, pregame and historical packs are deployed. See CHANGELOG.md. |
