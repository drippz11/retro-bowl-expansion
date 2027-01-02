# Project Perfection Checklist

Updated: 2026-01-02

Current 35-phase status register, upload audit and next slices: [PROJECT_PERFECTION_STATUS.md](PROJECT_PERFECTION_STATUS.md). This file keeps the milestone history below.

V0.18.0 adds Football IQ: 10 offensive and 15 defensive schemes with team identities, CPU play-call and defensive adjustments through real native modifier hooks, weather and crowd models wired to passing, kicking, QB comfort and false-start risk, opponent scouting and game plans, live sideline tools, and a Film Room built from native stats and officiating history. Unit tests pass (19 football tests; full suite: 471 passed, 17 skipped, 0 failed). Review fixes cover numeric native team handles and exact team aliases (Georgia vs Georgia Tech), non-compounding QB comfort throws, preserved situational fronts and prevent weight, enforced-penalty accounting, overtime Film Room saves, and tempo/discipline/roster-talent effects. Local built-site browser checks confirmed the hub card, live conditions banner, IQ button, native pause/resume, scouting and game plan tabs, real defensive-priority and weather modifier outputs, CPU call logging, live Film Room/Sideline/Schemes rendering, and after fixes distinct Georgia/Georgia Tech identities with correct scouting and no module console errors. A full human-offense drive for the sideline call and timeout buttons was not clicked; production Pages verification is pending. Blockers for substitutions, manual replay, true Coach Mode simulation, CPU fourth-down overrides, full individual box scores/records links and recruiting scheme fit are listed in the release notes and UI.

V0.17.0 fixes the flag screen: an on-field pixel referee throws a flag before the call, followed by a compact penalty card. Live-ball rules now include tripping, chop block, blindside block and leaping, all penalty types start on with frequency 15, and the default play clock is 25 seconds (20/25/40 choices, version 2 migration). Unit tests and local built-site browser checks confirmed the clock countdown, delay of game, referee throw and automatic holding enforcement. The human decision prompt still needs a full browser drive, and the production Pages build for 0.17.0 is not checked yet.

V0.16.0 rebuilds both playbook surfaces as original command-center menus: a pre-snap Playbook Command Center with 13 native-route concepts, a situation-aware staff pick, custom plays and a five-receiver editor, plus a four-tab Playbook Designer Command Center with 14 offense playbooks, 11 defensive packages, a live game plan simulator and Scheme Lab. Local built-site browser checks covered both menus and calling plays in an Exhibition match; the production Pages build for 0.16.0 and deeper trainer/route-lab features remain open.

V0.15.0 merges newer upstream work and adds tested X-Factor broadcast cards, longer quarter options, QWERTY name entry, live penalty follow-through and speech-only name normalization in commentary. Native browser gameplay checks for the newest cards and penalties remain open. See `docs/INTEGRATION-INVENTORY-2026-12-31.md`.

V0.14.0 ships a tested longevity and sharing slice: Football Eras entry hub with real rule/archive links, custom Playbook Designer schemes wired to CPU play calling, offline validated Community Hub share codes, and Game Studio PNG posters. Full historical franchise saves, route-level play design, online community features, gameplay capture and replay tools, plus the other listed longevity features, remain open.

V0.13.0 ships a tested first slice of Player Identity, Gamebreakers and Football Intelligence: 101-ability registry, six match-scoped Gamebreakers, functional native modifier hooks, tendencies, development traits, personalities, skill caps, confidence/fatigue/momentum, historical presets, settings presets and validated editor. Remaining items (full card tabs, scouting reveal, skill trees, chemistry, depth roles, film room, practice drills, Career/Coach progression, stadium HFA, season-specific historical variants) are still open.

## Shippable Milestones

Each milestone ships only when its acceptance evidence is real: functional code connected to gameplay/simulation/native menus, deterministic tests plus a built-game or live check, a version/release note, and a verified GitHub Pages deploy. File or menu presence is never completion evidence.

| Milestone | Scope | Ships when (acceptance evidence) | Status |
| --- | --- | --- | --- |
| **M0 — Officiating engine core** | Full penalty catalog, yellow flags, dead-ball/live detection, accept/decline, offsetting fouls, automatic first downs, loss of down, nullified touchdowns, clock/score/stat restoration, league and era enforcement, kickoff out-of-bounds presentation bridge, single-owner penalty rolls. | Engine enforces every listed rule family; deterministic tests cover duplicate-score/stat/freeze paths; settings expose league and era; existing penalty, review and gameplay tests pass. Native browser gameplay check remains open. | In progress: engine, CPU-possession paths and live special-teams resolution unit-tested plus built; event-specific detection and native browser gameplay checklist pending (M0.1) |
| **M0.1 — Penalties follow-through** | CPU-possession pre-snap/live penalties, live punt/field-goal/kick return foul enforcement beyond the kickoff out-of-bounds bridge, on-field targeting disqualification flow, in-game verification of every rule. | CPU snaps can draw and atomically enforce penalties without double rolls; live punts/FGs/returns enforce special-teams fouls; browser checklist passes. | In progress: CPU-possession and live punt/FG/kick-return special-teams resolution wired and unit/build tested; native browser penalty checklist and targeting disqualification flow pending |
| **M1 — Reference-pack reconciliation** | Inspect RBC Remake offline ZIP and other imported packs; licensing/authorization manifest; reuse compatible code/assets; independently implement equivalents. | Packs inspected and inventoried, compatibility notes recorded, authorized assets/code integrated without replacing the native engine. | Blocked: RBC Remake ZIP is not present in the workspace |
| **M2 — Core gameplay engine** | Playable offense/defense/special teams, advanced CPU, custom playbooks/formations/hot routes/audibles, joystick movement and throws on the run, blocking/coverage/pursuit/tackling, challenges/replays/referee reviews/chain measurements, fatigue/injuries/weather/substitutions, quarter lengths to 15 minutes, Coach Mode jump-in, practice facilities/controls. | Each gameplay slice is played in the built game, not only unit-tested; saves and pixel gameplay remain intact; Chromebook/mobile frame budget checked. | In progress (foundation and individual hooks exist) |
| **M3 — Historical football** | NFL 2002–2026 Exhibition and Coach Mode; historical college FBS/FCS/DII seasons; authentic rosters/appearances/schedules/conferences/draft classes/era rules; BCS and CFP formats; custom playoffs and league rules; automatic Historic Moments injection; replayable personal Instant Classics. | Every playable season resolves real rosters and schedules; missing data blocks launch instead of fictional filler; season progression and rules verified in built game. | In progress |
| **M4 — Conference Realignment Center** | Polished galaxy-themed realignment UI: historical presets, custom conferences, independents, divisions, unrestricted team movement, championship and scheduling settings. | Realignment applies to future seasons' schedules, recruiting, rankings, standings, playoffs and job offers, verified across a multi-season simulation. | In progress (queue and partial adapters exist) |
| **M5 — Dynasty, franchise and career** | Coaching staffs/contracts/carousel/AD expectations; recruiting, National Signing Day, transfers, NIL, development; spring games/camp/position battles; weekly film study/game planning; NFL free agency/cap/contracts/trades/fantasy draft; live NFL Draft War Room; high-school freshman/JV/varsity progression; UFL and CFL rules; campus/city views; Trophy Room/Hall of Fame/record books; stadium finances/concessions/facilities/CPU organizations; global sortable stats. | Every subsystem changes real saves and simulations; long-run simulations stay bounded and save-compatible; each sub-area ships as its own functional slice (M5a pro front office, M5b college recruiting/campus, M5c high school and alternate leagues, M5d history/records/stats). | In progress — M5a expanded in V0.8.9: CPU fifth-year options, transition tags, practice squads, waivers, compensatory picks, free-agency bidding and live draft-day trades with multi-year picks now change native state; broader M5 items and browser checks remain open |
| **M6 — Broadcast and immersion** | Distinct original network-inspired presentations, historical scorebugs, dynamic player-name commentary, referee announcements, lineups, pregame introductions, scoring transitions, injury/replay graphics, halftime/postgame shows, College GameDay, CFP rankings reveal, Selection Sunday, awards shows, weekly news, championship celebrations, dynamic storylines. | Packages run in live games across eras/leagues without blocking controls; timing has no duplicate graphics; reduced-motion/mobile paths checked. | In progress |
| **M7 — Creation, community and replay** | TeamBuilder, stadium creator, uniform designer, equipment; historical season/roster/draft class/league/challenge creators; Community Creations and compatible imports; achievements/challenges/replayability; secure multiplayer feasibility/implementation; every remaining master registry item. | Created content round-trips through saves and gameplay; imports validate and are authorized; multiplayer security/feasibility is documented and tested if implemented. | Mostly not started |
| **M8 — Quality and release gate** | Save compatibility, pixel football and galaxy branding, Chromebook/mobile performance, real gameplay/long-simulation verification, historical accuracy, menu navigation, statistics, version/release notes and live Pages deploys. | Release checklist passes with built-game/live evidence; no unverified claim is marked complete. | Continuous; M0 tests pass, browser checks open |

## Core Modes
- Exhibition: Partially Functional (historical teams and moments wired; browser verification pending)
- Coach Mode: Partially Functional (rules, rosters, broadcast wired; full playthrough pending)
- Career Mode: Partially Functional (player path exists; long-run verification pending)

## Historical Data
- NFL 2002-2026: Partially Functional (roster imports and opening rosters; certification pending)
- College (FBS/FCS/DII): Partially Functional (coverage report tracks gaps)
- Historic Moments: Tested (14 catalog entries, exact state injection implemented)

## Gameplay
- Playbooks: Functional in V0.16.0 (native-route pre-snap Playbook Command Center with 13 concepts, staff pick, custom plays and editor; CPU scheme designer with 14 offense and 11 defense packages, live Game Plan simulator and Scheme Lab. Formations, blockers and coverage shells are not drawn)
- Football IQ: Implemented and unit-tested in V0.18.0 (10 offense and 15 defense schemes, team identities, native-handled CPU play calling/defense/timeouts, weather, crowd, game plans, sideline play caller and timeout, Film Room; local browser checks pass and production release check remains; manual substitutions/depth editing, replay/challenges, true Coach Mode simulation, CPU fourth-down overrides, full individual box scores/records links and recruiting scheme fit are not wired)
- Penalties: Tested in unit tests and local built-site browser checks (V0.17.0: on-field referee flag throw, compact penalty card, tripping/chop block/blindside block/leaping, all penalty types on by default at frequency 15, 25-second play clock with 20/25/40 options and version 2 settings migration. Human decision prompt needs a full browser drive; on-field targeting/disqualification and production deploy remain open)
- Defense: Partially Functional (CPU defense exists; playable defense not complete)
- Sliders/Difficulty: Partially Functional (settings exist; engine hooks partial)
- Officiating: engine implemented and unit-tested for offline human and CPU possession; live punt, field-goal and kick-return special-teams fouls resolve atomically in the engine through native boundary patches; native browser gameplay checklist and event-specific detection remain pending
- Special teams penalty presentation: Kickoff out-of-bounds bridge kept recorded-only; live punt/field-goal/kick-return special-teams calls wired in the built game; live browser verification pending

## Presentation
- Broadcast networks: Partially Functional (many packages; visual verification pending)
- Commentary: Partially Functional (event feed fixed; timing verification pending)
- Stadium atmosphere: Partially Functional (crowd and audio controls exist)
- Referee flags/announcements/reviews: Tested in VM tests; native browser verification pending

## Customization
- Team Builder: Not started. The unreferenced local-only shell was removed on 2026-01-02.
- Uniform Designer: Implemented (local saved presets, live preview, opened from Explore Features and team dashboards; mobile live visual check pending).
- Stadium Builder: Implemented in V0.19.0 for Coach Mode college and NFL dynasties (live synthetic browser checks pass; real played-game field and save reload pending).
- Roster Editor: Not started. The unreferenced local-only roster shell was removed on 2026-01-02.
- League Creator: Partially implemented and unit-tested for local custom leagues with logos and fields; broader creation and sharing are pending.
- Save Management: Unit-tested with named slots, validation and local backup export/restore; backup controls are in Trophy Room. Full live restore check pending.
- Other unreferenced creator shells were removed on 2026-01-02. See `PROJECT_PERFECTION_STATUS.md` for the current register.

## Save & Deployment
- Save protection: Partially Functional (multiple slots foundation)
- Penalty settings: Save-compatible (same storage key, added optional league/era fields with defaults)
- GitHub Pages: Tested (latest deploy verified)

## Next Priorities
1. M0.1: run the native browser penalty checklist (CPU snaps and live punt/field-goal/kick-return calls) and add on-field targeting disqualification flow.
2. Browser smoke tests for Exhibition, Coach, Career, Historic Moments.
3. Finish save management UI and slot picker.
4. Audit player appearances (Eli Manning and others).
5. Verify historical season progression in Coach Mode.
