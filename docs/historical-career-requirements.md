# Historical and career expansion requirements

Status: requirements only; not implemented.

- Every individual starting season 1998–2026 must have year-appropriate rosters, teams, rules and available historical data.
- For season Y, the following offseason uses college recruiting class Y+1 and NFL draft class Y+1. Continue sequentially in subsequent seasons. Example: 2024 college season -> 2025 recruiting class; 2011 NFL season -> 2012 draft.
- Maintain stable player IDs across levels and years; prevent duplicate players, incorrect eligibility and premature draft entry. Historical prospect pools should reflect actual class membership, while user decisions can alter destinations. Support alternate timelines and connected college-to-NFL exports without duplicate prospects.
- Use verified historical data where available; explicitly label missing or generated data, including future classes. Do not represent fictional data as historical fact.
- Tests must cover all 29 starting years, consecutive offseason transitions, player identity and eligibility, save/load and imported draft class deduplication.
- Explore optional middle school Career Mode (grades 6–8), with fictional local teams, feeder schools, age-appropriate progression, shorter games, position changes, youth playoffs and transition to high school. Preserve existing high school, college and NFL entry points. Middle school is optional and feasibility-dependent.

## Oldest-first roster and throwback implementation

New work proceeds from 1998 through 2026, inclusive. Preserve already working later-season exhibition rosters. Build the source register and per-year coverage for Division I-A/FBS, Division I-AA/FCS and Division II. Actual historical membership must be tracked independently of the current engine's conference/UID mapping. Do not activate historical Coach Mode until the existing readiness checks pass for the requested year. Imported 24-slot exhibition selections are not complete dynasty rosters.

### Primary source register

- NCAA records: https://www.ncaa.org/championships/statistics-and-records/football/ — national records and historical statistical rankings for all divisions; rankings are not complete rosters.
- Sports Reference: https://www.sports-reference.com/cfb/ — historical Division I team pages; 1998 Tennessee and Georgia roster pages located; root access may be restricted.
- D1SportsNet: https://d1sportsnet.com/football/stats/ — season statistical index including https://d1sportsnet.com/football/stats/1998/; not a substitute for all-player rosters.
- University season archives: prefer primary roster lists for actual names and positions. 1998 Tennessee, Montana and Harding are initial verified roster selections. North Dakota State's 1998 roster lists a combined K/P; retain as a research source, do not create a duplicate athlete to fill two mandatory engine slots.
- https://github.com/jtrosclair/ncaa-98-01-ps1-naming — CC BY 4.0 contributor source metadata; research lead only. Do not import game roster exports or assume a game-derived class/position is historical fact.

### 1998 starting milestone

| School | Historical division | Source | Status |
|---|---|---|---|
| Tennessee | I-A | https://utsports.com/sports/football/roster/1998 | 24 real players selected |
| Montana | I-AA | https://gogriz.com/sports/football/roster/1998 | 24 real players selected |
| Harding | II | https://hardingsports.com/sports/football/roster/1998 | 24 real players selected |
| North Dakota State | II | https://gobison.com/sports/football/roster/1998 | roster located; single K/P requires engine-safe solution |
| Georgia | I-A | https://georgiadogs.com/news/2009/2/9/Starting_Line_ups_from_1957 | starters located; complete slot coverage still to verify |

These are only the first three playable selections, not complete coverage of 1998. All remaining historical schools, full dynasty rosters, conference alignment, schedules and class pools remain outstanding.

## Season-by-season release gate

Finish the oldest incomplete year across I-A, I-AA and II before historical notes and dynasty work for that same year. Preserve later already-deployed exhibition data. A 24-player selection is not a complete roster. The 1998 source audit emits published roster lists and a historically classified school inventory; source membership counts are not certified national denominators until cross-checked against NCAA records. No historical franchise unlock until all required schools' full rosters, era data, engine integration and save tests pass.

1998 membership data: https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/cfb_groups . Official NCAA archived team and individual statistical rankings for all three divisions are linked from https://www.ncaa.org/championships/statistics-and-records/football/ but the old direct PDF URLs were inaccessible during review. Additional official school pages are recorded in `expansion/historical-1998-sources.json`.

### Completion tracker

The deployed `historical-coverage.html` page uses `historical-completion.json`, which separates known school leads, parsed published lists, source gaps, missing player fields and independently verified full rosters. It covers every requested starting year (1998–2026); unreviewed years are explicitly incomplete and never treated as having zero participating schools. Newly added source URLs are registered in `expansion/historical-1998-sources.json`. The current focus remains 1998. No gameplay or save integration has been changed.

1998 D2 secondary membership leads: https://en.wikipedia.org/wiki/1998_NCAA_Division_II_football_season . The separate lead register contains 148 school entries from conference and independent standings, including discontinued programs. They are a research queue, not certified membership. Mixed NCAA/NAIA members without evidence of NCAA D2 status are not included. Verify historical classifications and reconcile duplicate names before certification.

## Revised starting-year priority

Use the earliest large usable dataset (2009 onward) rather than holding all development behind incomplete 1998 archives. 2025 currently has the widest coverage across FBS, FCS and D2. Historical roster preview in college Coach Mode is intentionally distinct from a finished throwback franchise: it seeds supported first-season native team rosters from validated data, retains native generated players for uncovered teams, and uses modern rules/conferences/calendar. Existing saves and subsequent roster progression are not overwritten. Keep 1998 research and the full historical readiness requirements intact.

## Historical customization and NFL roster preview

The roster-preview designation remains until coverage and era gameplay are complete. NFL roster selections from nflverse weekly rosters (2002–2025) use each club's earliest regular-season week with a valid 24-slot lineup and are added only if all 32 native clubs are covered. Old club codes (BLT, CLV, HST, SL, SD, OAK, STL, LAR) map to the 32 native clubs. Full source lists and the chosen week per club are retained separately, with estimated ratings and current club identities. 1998–2001 remain unselectable: weekly rosters start in 2002 and the native league has 32 club slots, while those seasons had 30 or 31 clubs. Native drafts already use college departures; preserve that bridge rather than importing predetermined historical results. Rule policy is saved per Coach Mode slot, changeable from native Options: Native, Yearly changes, Custom. The first live adapter is NFL overtime. College NIL, transfer, BCS/CFP, alignment, schedule and NFL playoff/schedule values remain reference-only until adapters and tests exist. NCAA NIL effective July 1, 2021: https://www.ncaa.org/about-us/history/ ; transfer portal launched October 2018: https://www.ncaa.org/news/media-center-2022-transfer-trends-released-for-divisions-i-and-ii/ ; NFL 2021 17 games: https://www.nfl.com/news/nfl-season-to-feature-17-regular-season-games-per-team ; NFL 2020 14 playoff teams: https://www.nfl.com/news/owners-approve-expanding-postseason-to-14-teams-0ap3000001107961 ; NFL 2025 regular-season overtime: https://www.nfl.com/news/looking-at-tweak-to-kickoff-other-rules-changes-for-2025-season .

Manual conference realignment is available in the rules panel for Custom Rules saves. It uses the native saved offseason conference-move queue and rollback, including moves between the supported active conference tiers. The historical membership source is retained as a separate checksum-verified archive. Automatic historical realignment and extinct conference geometry remain pending; do not claim exact historical alignment yet.
