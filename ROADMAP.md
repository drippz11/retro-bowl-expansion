# Retro Bowl Expansion roadmap and status

Updated: 2026-12-29

This file tracks the master roadmap status. Status values: Not started, Researching, In progress, Implemented, Tested, Deployed, Blocked.

| Area | Status | Notes |
| --- | --- | --- |
| Stability, workflows, saves | Deployed | Both workflows pass; native engine, saves, pixel art preserved. |
| Historical NFL rosters | Deployed | 2002–2025 complete (32 clubs); 1998–2001 blocked by 30/31-club league sizes and weekly roster start year. |
| Historical NCAA FBS rosters | In progress | 2009–2012 partial; 2013–2025 128–138 schools; 2004–2008 blocked on missing positions. |
| Historical NCAA FCS rosters | In progress | 70–105 schools 2013–2024; 125 in 2025; 2009–2012 not in bulk source. |
| Historical NCAA Division II rosters | In progress | 2025 has 113 schools; official school archives add 5 schools for 2006–2024 (PR batch 4). Not all 160 schools covered. |
| Historical Coach Mode rosters | In progress | College opening rosters load for 2009–2025. Historical college Coach Mode overtime and CFP field size (4 teams 2014–2023, 12 teams 2024+) follow the season year. BCS bowl selection and other adapters are still pending. Label stays ROSTER PREVIEW until rosters and other adapters are complete. |
| Player appearance system | In progress | ID-based persistent registry, distinct faces, overrides, audit (PR #20). All faces are fallbacks: 0 verified, 0 approximate. Photo references, appearance editor UI and equipment not built. |
| Football Eras / yearly rules | In progress | Year profiles for 1998–2026 in `coach-eras.js` include overtime, FBS bowl/playoff format, FCS and Division II playoff field metadata. NFL overtime, historical college Coach Mode overtime and 2014+ CFP field adapters are live. BCS bowl selection, recruiting, NIL, portal, calendar and realignment adapters not built. |
| Branding | Deployed | In-game title, welcome, credits and menu branding use Retro Bowl Expansion. |
| Commissioner Mode / custom conferences | In progress | Manual conference move queue in Custom Rules; full Commissioner Mode not built. |
| Stats Central | Not started | Requires every-player statistics, sorting, filters and profiles. |
| League rosters and depth charts | In progress | Historical lineups exist; full league roster browser not built. |
| Franchise and Dynasty, draft, career, presentation, social, awards, stadiums, weather, finances | In progress / Not started | Earlier broadcast, commentary, pregame and historical packs are deployed. See CHANGELOG.md. |
