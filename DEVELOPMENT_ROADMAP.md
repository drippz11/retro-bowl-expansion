# Retro Bowl Expansion — Development Roadmap

Updated: 2026-12-29
Primary development agent: Buffy (Freebuff)
Repository: https://github.com/drippz11/retro-bowl-expansion
Live site: https://drippz11.github.io/retro-bowl-expansion/

This is the permanent roadmap. Every requested feature stays here, including old requests when newer requests arrive. Update this file after every merged batch. Status values: Deployed, Implemented, In progress, Researching, Blocked, Not started.

## Rules for every batch

- Preserve the native Retro Bowl engine, pixel art, native pixel font, controls, gameplay and save compatibility.
- Presentation and menu code may observe engine state; it must not replace the engine or break saves.
- Never invent players, statistics, portraits, ratings, championships, establishment dates or historical facts. Unknown data stays explicitly unknown.
- Use official APIs and downloadable datasets. Respect licenses, rate limits and terms. Never store API keys in the repository, deployed game or chat.
- Do not load the full database at startup. Use build-time indices, lazy loading by season/team, caching and stable IDs.
- Keep historical seasons on Preview/ROSTER PREVIEW until documented completeness and gameplay checks pass.
- Every feature needs: implementation, automated check where practical, live verification, `CHANGELOG.md`, `DEVELOPMENT_STATUS.md`, `expansion/host.html` update notes and native version label sync.
- Deploy through a pull request. Verify the live build before announcing deployment.
- Version labels: current release remains `0.7.2`; `0.7.3` is reserved for the planned menu music update. Do not advance to `0.7.3` before that work.

## Current batch — V0.14.0 Long Game, Playbook Designer, Community Hub and Game Studio

- Implemented and tested slice: six Football Eras entry cards linked to real college/NFL archives and dynasty rule profiles; Playbook Designer custom offense/defense schemes wired to the real CPU pass-call engine; offline Community Hub share codes with checksum, validation and real apply paths for uniforms, playbooks, custom scenarios and ability packs; Game Studio canvas PNG templates with native match score loading.
- Remaining from the longevity/sharing roadmap: native historical franchise saves and era transitions (expansion teams, uniforms, equipment, broadcast evolution); full route/blocking/option/motion play designer; online Community Hub with accounts, searching, ratings and weekly features plus roster/league sharing; gameplay screenshot mode, cinematic replays and automatic highlight reels; advanced pre-snap controls, signature animations, Road to the Super Bowl, Commissioner Mode, dynamic rivalries, Ultimate Challenge Mode, coaching legacy, player legacies, Broadcast Director, expanded equipment and the Football Encyclopedia.

## Previous batch — V0.13.0 Player Identity, Gamebreakers and Football Intelligence

- Deployed/implemented slice: 101-ability central registry, five tiers, six match-scoped Gamebreakers (Unstoppable, Freight Train, Field General, Shutdown, Ice in His Veins, Clutch Kicker), functional native modifier hooks, deterministic tendencies/development traits/personalities/skill caps, confidence/fatigue/momentum, 15 historical player presets, settings screen with five presets, player card/editor and validated pack import/export.
- Remaining roadmap work from the mega update: full ten-tab card, advanced scouting reveal/combine, position skill trees and development point spending, chemistry and locker-room systems, depth-chart roles/packages, weekly game plans/film room, practice drills and custom matchups, Career Mode ability progression, coaching ability trees, stadium-specific home-field pressure and penalty integration, full wear substitution AI, and season-specific historical ability variants.

## OpenHands transition audit (2026-12-29)

- No open pull requests exist.
- No remote branches authored by OpenHands remain.
- Older remote branches are stale copies of work already merged through previous pull requests; no blind merge or deletion was done.
- All active work continues on `main` through Buffy pull requests.

## Feature roadmap

### 1. Historical data foundation

| ID | Feature / requirement | Status | Dependencies | Testing requirements | Remaining work |
| --- | --- | --- | --- | --- | --- |
| H1 | Master team registry: NFL, FBS, FCS, D2, D3, historical-only college programs; permanent IDs; names, abbreviations, year conference/division, colors, rivals, active seasons; null unknown fields | Deployed (PR #27) | Native Teams_CO/Conferences, 1998–2026 conference archive, 32 NFL clubs | Registry uniqueness/build test (`test-master-teams.py`), live JSON check | Add stadium, establishment date, historical uniform and championship sources. Prepare D3/NAIA/JUCO/AFL/AAFC fields for future selectable use. |
| H2 | Historical NFL rosters from nflverse weekly rosters | Deployed 2002–2025 (32 clubs × 24 slots, 24 seasons) | nflverse weekly rosters | Importer tests, roster verifier, live dashboard | 1998–2001 blocked by 30/31-club league sizes and weekly roster start year. Add full player metadata (height, weight, college, draft, stats, awards, hometown). |
| H3 | Historical college FBS/FCS rosters from CFBD/NCAA/SportsDataverse and official school archives | In progress | CFBD/NCAA bulk sources, school archive cache, 24-slot mapper | `test-historical-exhibition.py`, `verify-imported-rosters.mjs` | 2009–2012 FBS partial, FCS missing from bulk source. 2013–2025 mostly covered. 2004–2008 blocked on missing positions. Pre-1998 not covered. 49 playable college teams have no roster data yet. |
| H4 | Historical Division II rosters and official school archives | In progress | School archive cache (`official-college-rosters.json`), Sidearm parser | `test-college-official.py`, roster verifier | 23 schools in cached official archive (336 school-seasons, 37,793 parsed players; 11 new D2 archives added in roster batch 2 with 164 school-seasons and 18,519 players) and 113 D2 teams in 2025 bulk. Expand to all 160 native D2 schools and historical-only D2 programs. Fill incomplete K/P seasons. |
| H5 | Permanent player records with full identity and source fields | In progress | Roster importers, player ID registry | Import schema/duplicate checks, appearance audit | Imported records currently cover ID, name, team, season, jersey (partial), position, age/class (partial), source, confidence partial. Missing/partial: height, weight, eligibility, hometown, recruiting, stats, awards, draft info, transfers, last verification date. |
| H6 | Historical Coach Mode opening rosters | Deployed preview 2009–2025 | Imported roster index, native roster loader | Coach preview test, live Coach Mode checks | Improve coverage and missing positions. Keep Preview label until completeness gates pass. |
| H7 | Historical rules / era metadata and adapters | In progress | `coach-eras.js`, native rule code | All-year era tests, native patches, live gameplay checks | Deployed: NFL overtime adapter, college Coach Mode overtime 1998–2026, CFP field size 2014–2026. Pending: BCS bowl selection 1998–2013, FCS/D2 brackets, full schedule/calendar, recruiting, NIL (2021+), transfer portal (2018+), eligibility, transfer rules, NFL rule changes beyond overtime. |
| H8 | Historical conference alignment and Commissioner-mode realignment | In progress | 1998–2026 conference archive, native saved offseason move queue, `dynasty-rules.js` | Preset/rollback tests | Deployed: 2009 SEC and classic Pac-12 presets, membership browser, manual move queue/rollback, master year conference/division data. Pending: automatic historical alignment for Coach Mode, extinct conference geometry, full Commissioner Mode, custom league editor. |
| H9 | Historical franchise mode and Coach Mode crash fix | In progress / Researching | Complete rosters, rules adapters, save migration, native league setup | Full historical start-to-postseason play-through, save reload, no-crash check | Earlier Coach Mode crash could not be reproduced in tested paths; keep monitoring. Historical college Coach Mode still uses Preview and incomplete rules. Full historical franchise release is pending completeness. |
| H10 | Era-adjusted player ratings | In progress | Verified per-season stats, awards, playing time, era factors | Method tests, rating provenance audit | All-time engine supports verified/era-adjusted score fields and states the missing-evidence fallback. Imported rosters currently have only position-based game rating estimates. Need verified stats pipeline and documented era adjustment formula. |
| H11 | Automated all-time teams for every playable team | Deployed core (PR #29) | Master registry, authored/imported/NFL rosters, `all-time-engine.js` | `all-time-engine.test.mjs`, live engine build check, exhibition validator | 412 of 459 playable teams covered (380 college, 32 NFL), 1,648 method lineups after the DII archive batch (verified live build `ef680c4d`). Four methods live: best season, best career, era-adjusted greatest, custom. 47 playable college teams unavailable because no verified roster data exists. Need data imports for those teams, more verified stats/awards for stronger selection, and optional all-time use outside college exhibition. |
| H12 | Player facescan / portrait system | In progress | `appearance.js`, persistent player IDs, licensed photo references | Appearance tests, portrait audit/duplicate check, live UI check | Deployed: ID-based registry, distinct fallback faces, override storage, audit. Current live: 103,632 generic fallbacks, 0 verified, 0 approximate, 0 duplicate warnings. Pending: verified photo matching by player ID plus biography, year-specific photo versions, authorized pixel portrait creation, manual portrait editor, source/rights registry report. |
| H13 | Historical coverage dashboard | Deployed (PR #27, #28, #29) | Build outputs, `build-historical-dashboard.mjs` | Workflow build, live browser check | Tracks registry, season coverage, roster/faces/portrait counts, all-time coverage, rules matrix and 1998 audit. Extend as new data sources and statuses complete. |
| H14 | Performance and data loading | In progress | Compact indices, lazy `available(uid)`, caching, indexed IDs | Load/performance checks, mobile check | Authored/imported indices are lazy by team/season. Pending: compressed datasets, cache invalidation/versioning, incremental updates, save-file migration, mobile optimization and larger roster scale testing. |

### 2. Historical roster engine completion (current all-time assignment follow-through)

The automated all-time engine assignment is deployed. It builds real-player 24-slot lineups, never creates fictional substitutes, exposes four selectable methods, shows selected season and qualification reason, and supports local custom picks.

Remaining follow-through:
- Import verified rosters for the 49 unavailable playable college teams so every playable team eventually has an all-time roster.
- Add verified stats, awards, championships and draft data so best-season, best-career and era-adjusted rankings use real production instead of rating estimates.
- Add all-time access beyond college exhibition where engine support exists (historical franchise/custom matchups) after rules and save compatibility allow it.
- Expand all-time audit to record method differences, missing evidence and data confidence per player.

### 3. Individual player facescans and gear

| ID | Feature | Status | Dependencies | Testing requirements | Remaining work |
| --- | --- | --- | --- | --- | --- |
| P1 | Verified portrait registry and photo matching | Researching | Licensed Wikimedia/NFL/ESPN/Hall of Fame/school archive references, player ID + biography corroboration | No duplicate/conflict warnings, portrait coverage report, live display check | Connect real photo references with rights metadata; support college, rookie, prime and veteran versions; never infer appearance from name, school or demographics. |
| P2 | Original pixel portrait generation from verified references | Not started | P1, native face layout | Visual regression check, sprite dimensions/quality checks | Create original Retro Bowl-style pixel portraits matching verified visual traits (hair, facial hair, face shape, visible complexion, headbands) and year versions. |
| P3 | Manual portrait editor | Not started | `appearance.js` overrides, UI standards | Override/reset tests, save compatibility, mobile test | Build pixel UI editor with face controls, quality/approximate marking, source note and reset. |
| P4 | Advanced uniform and gear editor | Not started | Native equipment/rendering inspection, asset pack schema | Save/load test, cosmetic-only test, sprite check | Helmet/facemask types, visors, arm sleeves, wrist tape, gloves, towels, leg sleeves, cleats, home/away gear presets; persist per player; no rating effect. |
| P5 | Custom end-zone celebrations | Not started | Native animation/collision inspection | Interruptible/cosmetic test, gameplay fairness test | Spike, salute, flex, griddy-inspired footwork, team celebrations; must not affect movement or collisions during live play. |

### 4. Native UI overhaul and menus

Visual standard: the native Coach Mode Scorebug selection screen. Use native pixel font, pixelated buttons, compact layout, Galaxy backgrounds and the existing Retro Bowl look. Preserve controls, saves and performance.

| ID | Feature | Status | Dependencies | Testing requirements | Remaining work |
| --- | --- | --- | --- | --- | --- |
| U1 | Native UI overhaul with Coach Mode Scorebug visual standard | Not started | Upstream UI patches, Galaxy styling | Desktop/mobile visual check, keyboard/touch test, no console errors | Restyle expansion menus and overlays to native pixel style; keep controls and gameplay intact. |
| U2 | Pixelated League Rules menus | In progress | `dynasty-rules.js`, native settings patches | Rules tab/preset/rollback tests | Functional rules exist; League Rules now uses the RBUBoot pixel font, blocky beveled pixel buttons, pixel borders, and Galaxy backdrop on the Coach Mode Scorebug visual standard. Remaining: restyle other expansion menus and verify visually on desktop/mobile. |
| U3 | Galaxy backgrounds everywhere appropriate | In progress | `galaxy-options.js` | Room coverage test, reduced-motion/mobile check | Galaxy overlay exists on Options pages, expansion pickers and the League Rules full-screen menu; extend consistently to new menus while preserving readability. |
| U4 | Improved Options organization | In progress | Native Options room patch | Options navigation/regression test | Existing expansion settings split across rooms; consolidate logically without hiding native controls. |
| U5 | Coach Mode Scorebug selection screen as menu standard | Implemented reference | Native scorebug settings screen | Visual comparison check | Use as template for new menus; keep exact selection state and preview behavior. |
| U6 | Franchise dashboard | Not started | Franchise/dynasty state, save data, historical data | Read/write save tests, mobile layout check | Build functional franchise overview: team, season, record, roster/depth, staff, finances/cap where supported, awards, history, next actions. |
| U7 | Customization hub | Not started | Asset packs, uniform/gear/playbook editors | Persistence/schema validation, reset test | Central hub for uniforms, gear, playbooks, broadcasts, portraits, stadium/weather themes; no placeholder-only screens. |
| U8 | Campus View and City View | Not started | Optional setting storage, original pixel scenes, team/university data | Setting off/on test, performance/mobile check, optional-by-default check | Both views must be optional settings. Use original art, not copied assets. Preserve native gameplay and performance. |
| U9 | Advanced playbook editor | Not started | Existing playbook system, native formation/play data | Schema/validation tests, gameplay test | Functional formation/play editing, save/import/export and safe fallback; preserve default playbooks. |
| U10 | Stats Central | Not started | Verified every-player statistics, indexed data, lazy loads | Sorting/filter/search tests, profile tests, mobile check | Every-player stats browser, season/team/position filters, player profiles, career splits, source labels, historical/current separation. |
| U11 | Media systems | In progress | Broadcast modules, commentary, pregame | Existing broadcast tests plus live gameplay check | Improve network intros, player spotlights, live event graphics, statistics, broadcast settings, media hub and replay/recap presentation. |
| U12 | Classic Madden-inspired features | Not started | Franchise/dynasty state, UI hub | Mode tests, save compatibility | Implement functional classic-style franchise features selected for the project: team management, depth chart, player progression, weekly preparation, awards, records, presentation. No placeholder screens. |
| U13 | Menu music update | Not planned yet | Audio asset licensing/creation, menu integration | Audio autoplay/fallback test, mute/settings test | Reserved for v0.7.3. Do not start or label release v0.7.3 until previous v0.7.2 items are finished, tested and polished. |

### 5. Broadcast, gameplay and presentation

| ID | Feature | Status | Dependencies | Testing requirements | Remaining work |
| --- | --- | --- | --- | --- | --- |
| B1 | Network scorebugs and broadcast packages | Deployed | `classic-broadcast.js`, `broadcast-presentation.js` | Broadcast tests, live gameplay check | Maintain; add further original designs only after verified live checks. |
| B2 | Commentary and studio analyst voices | Deployed / In progress | `stat-commentary.js`, SpeechSynthesis/recorded fallback | Voice tests, live gameplay check | Male voices only, natural voices, no robotic fallback, no replayed crowd/commentary loops. Expand verified recorded studio features. |
| B3 | Pregame cards, scouting, historical labels and stats | In progress | Verified catalog (`pregame.js`), roster stats | No fabricated stats test, live pregame check | More verified player/team records; historical season labels; scouting cards; no invented numbers. |
| B4 | Stadium atmosphere and weather | Deployed partial | `stadium-atmosphere.js`, settings | Atmosphere tests, live audio check | Crowd bed, energy reactions, volume/enable settings live. Stadium/weather visual themes and playoff field art pending. |
| B5 | Manual punting, scramble passing, longer quarters, slow sim, pick-six stat, accurate team ratings | Researching | Native gameplay code inspection | Gameplay tests, save compatibility | Verify which already exist in native engine, then implement only missing features without breaking gameplay. |
| B6 | Season simulation and game-day setup | In progress | Exhibition/Coach setup, historical rules | Setup/save tests, simulation test | Independently selectable historical seasons/teams exist in exhibition. Expand game-day setup: venue, uniforms, broadcast, opponent scouting, CPU simulation. |
| B7 | Historical record book and cross-era exhibition | In progress | Verified historical stats | Record accuracy audit, no-fake test | All-time and cross-era exhibition engines exist. Need verified records and historical leaders. |

### 6. Franchise, career, recruiting and lower divisions

| ID | Feature | Status | Dependencies | Testing requirements | Remaining work |
| --- | --- | --- | --- | --- | --- |
| F1 | Historical recruiting and NFL draft classes | In progress | `historical-classes.mjs`, `season-timeline.mjs` | All 29 start years, offseason Y→Y+1 tests, dedup tests | Contracts exist for class Y+1 after season Y. Verified historical prospect pools, connected college-to-NFL exports, alternate timelines and draft/recruiting UI still needed. |
| F2 | Coach career ladder, coach age and career-to-coach transition | Researching | Career mode and historical classes | Career flow/save tests | Choose coach age, dynamic aging, high-school-to-college-to-NFL ladder; preserve existing high school entry points. |
| F3 | Middle school / freshman / JV / deeper high school | Researching | Career mode, optional settings | Optional-mode tests, save compatibility | Optional middle school (grades 6–8) with fictional local teams is a documented possibility. High school state playoffs and freshman/JV teams are additional requests. Keep optional. |
| F4 | Recruiting shortlist, ATH versatility, transfers and eligibility | Not started | Player identity, recruiting/season systems | Position/eligibility/transfer tests | Recruiting school shortlist, ATH position versatility, transfer options, service-academy and historical NIL/transfer/eligibility rules with verified sources. |
| F5 | NAIA / JUCO / Division III selectable play | Researching | Registry data, native engine support | Data/selection tests | Master registry has D3 entries; NAIA/JUCO need sources, membership and roster data. |
| F6 | Commissioner Mode / custom leagues | In progress | Conference move queue, playbooks, rules | Custom league/preset/rollback tests | Manual conference move queue and presets exist. Team creation, player editing, custom playoff fields and rules, full custom league save flow pending. |
| F7 | Online co-op / position lock / cross-level exhibition / alternative leagues | Researching (deferred) | Multiplayer architecture, compatibility tests | Separate multiplayer test plan | Online features were explicitly deferred until offline features stabilize. UFL/CFL/arena feasibility not established. |
| F8 | Social, awards, stadiums, weather, finances, history screens | In progress / Not started | Franchise dashboard, Stats Central | Save/data tests, UI checks | Earlier presentation pieces exist. Functional awards, records, finances, stadium/weather systems and history screens still need implementation. |

### 7. Asset pipeline and data tools

| ID | Feature | Status | Dependencies | Testing requirements | Remaining work |
| --- | --- | --- | --- | --- | --- |
| A1 | Validated browser asset-pack importer | Deployed | Asset pack schema, local storage | `asset-packs.test.mjs`, live settings check | Supports audio/stadium/uniform/playbook/appearance/dynasty/broadcast/commentary packs under safe paths with authorization. Keep expanding editor integration. |
| A2 | External Football Asset Editor integration | Researching | Public SDK capabilities, licensed assets | License/origin validation tests | SDK is desktop editor-side and cannot control the browser engine. Near-term path: offline conversion scripts plus browser manifests. Never redistribute proprietary assets. |
| A3 | Playbook and play-calling system | Deployed partial | `playbook-system.js`, native play calls | `playbook-system.test.mjs`, gameplay check | Optional schemes/packages live. Advanced editor and custom playbook UI pending. |
| A4 | Import pipelines for every division and season | In progress | Official source access, checksum pinning | Importer tests, coverage dashboard | Continue automated expansion D2/D3/NAIA/JUCO, pre-1998 college, 1998–2001 NFL and missing early-2000s college seasons. |

### 8. Ultimate NFL Franchise, General Manager and Owner Mode (queued assignment)

Priority order follows the 52-part assignment. First functional batch adds role/preset/delegation/settings storage, real cap and contract views, and the pixel Franchise Central dashboard using native `RBC27ProLeague.state()` / `RBC27FranchiseCore`. It does not replace native systems.

| ID | Feature / requirement | Status | Dependencies | Testing requirements | Remaining work |
| --- | --- | --- | --- | --- | --- |
| NF1 | Franchise starting roles: head coach, OC, DC, GM, owner, owner+GM, historical coach, custom coach; delegation; historical/modern/custom starts | In progress | Native NFL league state, `nfl-franchise.js` | Role preset/delegation tests, save-field test | 8 roles, 8 presets and 13 delegation duties save per slot. Role choice is not yet a native start-flow wizard. |
| NF2 | Franchise Central dashboard: Home, Schedule, Standings, Roster, Depth chart, Contracts, Salary cap, Setup and future tabs | In progress | `nfl-franchise.js`, native league state | Pixel UI static test, live browser desktop/mobile check | Functional HOME, SCHEDULE, STANDINGS, ROSTER, DEPTH CHART, CONTRACTS, SALARY CAP, FRANCHISE SETUP. Pending: Scouting, Draft, Free agency, Trade center, Coaching staff, Game Day, Media, Stats Central, Awards, Ownership, Stadium, City View, Continue actions. |
| NF3 | Complete roster management: active, practice squad, IR, PUP, reserve, preseason limits, game-day active, waivers, releases, extensions, elevations, era rules, CPU same rules | Not started | Native roster/core, era rules | Roster-rule tests, seeded CPU checks | Active 24-slot roster and native release/sign exist. Lists, waivers, elevations, era-specific limits and full CPU parity pending. |
| NF4 | Advanced depth charts: starters, backups, slot/third-down/power/slot CB/pass-rush/return/long-snap roles, formation personnel, gameplay/sim effect, auto management | In progress | Native `lineup`/`toggleStarter`/`bench`, Franchise Central | Depth chart test, live native effect check | Editor uses native starter/bench choices and follows role delegation. Additional specialist roles, formations and auto-depth-chart management pending. |
| NF5 | Realistic contracts: length, base, signing bonus, guarantees, roster/workout bonuses, incentives, options, cap hit, dead cap, remaining guarantees, expiry | In progress | Native contracts in save, unified contract model | Contract math tests, save migration | Native salary/years/cap hit/remaining value shown. Signing bonus, guarantees, bonuses, incentives, options, dead cap and expiry rules pending; UI marks them as not tracked. |
| NF6 | Salary Cap Central: cap, space, hits, dead money, future obligations, projected space, rookie reserve, expiry; warnings; era/uncapped rules; CPU finance | In progress | Native `ceiling`/`payroll`/`room`/`draftReserve`, contract model | Cap-sheet tests, seeded CPU cap check | Real cap, payroll, space, rookie reserve, room, current-contract future obligations and over-cap/roster warnings shown. Dead money, projected cap growth, restructures and CPU cap planning pending. |
| NF7 | Contract negotiations with priorities, counteroffers, deadlines, occasional rejection | In progress (native base) | Native `renewalQuote`/`marketQuote`, contract model | Negotiation tests, refusal/deadline tests | Native salary/years/room quote and market rival offers exist. Expanded priorities, deadlines, counteroffer UI and rejection reasons pending. |
| NF8 | Restructuring: extensions, conversions, bonus restructures, pay cuts, options, post-June 1, tags, transition tags, fifth-year options, era rules, consequence previews | Not started | Expanded contract and cap model | Cap-consequence tests, exploit tests | Build after NF5/NF6 so guarantees and dead cap are real, not cosmetic. |
| NF9 | Trade center: players/current+future picks, multi-asset, conditional picks, swaps, interest/value, CPU factors, contender vs rebuild logic | Researching (native base) | Native roster/picks, trade engine | Trade-value tests, CPU fairness tests | Native projects include trade seams; expansion trade center and valuation not built. |
| NF10 | Trade block and deadline, CPU shopping/offers/rebuild selling/draft moves, historical deadline, media rumors from real interest | Not started | NF9, Media Center | Trade-block tests, rumor truth tests | Pending. |
| NF11 | Trade difficulty (easy/normal/realistic/hardcore), manual/commissioner approval, sandbox force trade, explanations, anti-exploit | In progress (settings only) | NF9, franchise settings | Difficulty/approval tests, exploit tests | Settings save in franchise setup; trade logic not yet connected. |
| NF12 | Scouting department: hire scouts by region/position/character/athletic strengths, accuracy by experience/resources, disagreements | Not started | Staff model, scouting data | Scout tests, fog-of-war tests | Pending. |
| NF13 | College prospect database with career stats/school/awards/recruiting/measurements/athletic/injury/potential/scheme/combine/reports, connected college players, historical/alternate classes | In progress (native contract) | College universe, `historical-classes.mjs`, player registry | Prospect identity tests, linked-class tests | Native linked college class and draft board exist; expansion prospect database and reports not built. |
| NF14 | Scouting reports: strengths/weaknesses/round/ranking/readiness/ceiling/athletic/technical/scheme/versatility/risk, hidden evidence, gems/busts | Not started | NF12/NF13 | Report evidence tests, hidden-attribute tests | Pending. |
| NF15 | Combine and pro days: measurements/drills/interviews/medical/pro days, correlation with attributes, stock movement without erasing college production | Not started | Player attributes, prospect DB | Combine correlation/stock tests | Pending. |
| NF16 | Mock drafts and big boards: dynamic projections using needs/rankings/scheme/scouting/capital/trades/timeline, user board, comparisons, updates | Not started | NF13, draft engine | Mock determinism/update tests, board tests | Pending. |
| NF17 | Complete NFL Draft presentation: stage, clock, order, rankings, needs, board, trades, announcements, portraits, stats, summaries, grades, commentary, watch/skip/sim, era lengths, intelligent CPU | In progress (native draft base) | Native `draft`/`select`/`continueDraft`, UI | Draft flow tests, CPU choice tests, live UI check | Native NFL draft and fantasy draft room exist. Expansion broadcast presentation, grades and draft-day UX pending. |
| NF18 | Draft-day trades: CPU up/down, reactions, future classes, pick ownership, no duplicates/missing picks, era compensation | Not started | NF9, draft engine, pick ledger | Pick-ledger invariant tests, trade tests | Pending. |
| NF19 | Rookie development/contracts: wage scale, negotiated early-era deals, fifth-year options, UDFA, minicamp, camp battles, development by coaching/play/time, late-round success | In progress (native base) | Native draft/development/contracts | Development/contract tests, bust/late-round tests | Native rookie wage scale, development points, playing-time growth and retirement exist; fifth-year options, UDFA, minicamp and expanded development pending. |
| NF20 | Complete free agency: negotiation periods, UFA/RFA/ERFA, tags, minimum, camp and in-season signings, waivers, era rules, active CPU competition, non-money factors | In progress (native base) | Native market/offseason offers, contract model | FA eligibility/offer tests, CPU activity tests | Native in-season market and two-round offseason market exist. Eligibility classes, tags, deadlines, UDFA/minimum logic and UI pending. |
| NF21 | Dynamic market value: age, position, current/career performance, development, injuries, scarcity, demands, market, alternatives, needs; career change; QB example | In progress (native base) | Native `veteranSalary`/`marketQuote`, verified stats | Valuation tests, age/position curves | Native age/position/ability/years valuation exists. Expanded performance/scarcity/market factors pending. |
| NF22 | Coaching staff: HC, OC, DC, ST, position coaches, S&C, medical, scouting; philosophies/abilities/development; affect gameplay/scouting/prep/development; hires/fires/retirements/jobs | In progress (V0.12.0 staff room) | Native office staff and `expansion/coaching-staff.js` | `expansion/coaching-staff.test.mjs` staff effect, hire/fire, contract, development and scouting tests | V0.12.0 adds coordinator, recruiting coordinator, eight position coach and three regional scout roles with real native staff maps, roster XP, recruiting modifiers, native pool scouting, contracts, salaries, specialties, trees, promotions, firings, retirements and extensions. Strength/medical staff and deeper gameplay prep effects remain. |
| NF23 | Coaching carousel/trees: careers, teams, records, titles, philosophies, assistant history, trees, reputation, contracts, promotions, former players, NFL/college movement | Researching (native base) | Coach registry, staff model, season history | Carousel tests, career-history tests | Native dynasty coaching projects exist; expansion integration and trees pending. |
| NF24 | Team scheme and personnel fit: offensive/defensive schemes, real performance effects, roster decisions, non-cosmetic fit | In progress (native base) | `playbook-system.js`, scheme profile | Scheme effect tests, fit tests | Optional playbook schemes change native pass/run probabilities; scheme fit not yet part of roster/player performance or hiring. |
| NF25 | Morale and locker room: playing time, contract, success, coaching, leadership, competition, loyalty, mentorship, captains/leaders, supported drama | Not started | Player registry, depth chart, contracts | Morale tests, extreme-drama tests | Native office morale is team-level only. Player-level chemistry pending. |
| NF26 | Player development and regression by age/position/potential/coaching/training/playing time/injury/performance/experience; breakouts, busts, late bloomers, veterans | In progress (native base) | Native development/retirement, staff, stats | Career-curve tests, seeded progression checks | Native OVR growth, unit staff bonus, development points and age retirement exist. Position curves, coaching/training/injury/performance factors pending. |
| NF27 | Optional training camp and preseason: battles, evaluations, drills, installation, chemistry, depth decisions, games, cutdowns, separate stats, automation | Not started | Offseason calendar, depth chart, development | Camp tests, stat-separation tests | Pending. |
| NF28 | Optional advanced Owner Mode: ticket/season ticket prices, merchandise, concessions, parking, maintenance, upgrades, staff/scouting/training budgets, marketing, finances, no unlimited money except sandbox | In progress (role/settings only) | NF6, stadium, finance model | Finance tests, sandbox tests | Owner role and preset save; native office credits/facilities exist. Business model and operations pending. |
| NF29 | Dynamic fanbase responding to performance/titles/rivalries/stars/prices/stadium/market/history/reputation/ownership; market differences; patience; poor management decline; Stadium Pulse/City View | In progress (native base) | Native office fans, stadium, City View | Fan response tests, market tests | Native team-level fans change with wins and facilities and feed office effects. Expanded model and City View link pending. |
| NF30 | Stadium management: capacity, surface, scoreboards, lighting, roof, suites, concessions, parking, accessibility, locker rooms, training, maintenance, renovations, real effects and visuals | Not started | Owner finances, stadium model, gameplay visuals | Upgrade/effect tests, visual check | Pending. |
| NF31 | Create-a-Stadium: name, seating, field/end zone/midfield/sideline colors, goalposts, scoreboards, architecture, roof, crowd, lighting, live pixel preview, presets | Not started | Tile renderer, asset editor | Preview/export tests, performance check | Pending. |
| NF32 | Optional relocation: market/fans/stadium/finances/ownership/league approval/cities/regional competition, keep or new identity, historical accuracy, links to City View/uniforms/stadium/schedule/records | Not started | NF28/30, history, City View | Relocation tests, historical guard tests | Pending. |
| NF33 | Create-a-Team: city/name/abbrev/logo/mascot/colors/uniforms/stadium/rivalries/conference/division/history, reuse customization/uniform editor, replace/expand, valid league | Not started | Uniform editor, league structure, customization hub | Validation tests, save tests | No invalid league configuration may be written. |
| NF34 | NFL expansion and expansion drafts: expansion team, protected lists, roster protection, realignment, schedule, picks, playoffs, documented historical rules, update actual structure | Not started | League structure/scheduler/draft | Expansion invariant tests, schedule tests | Pending. |
| NF35 | Connect historical NFL seasons to central rules: membership, relocations, expansion, divisions, schedule, playoffs, overtime, cap, FA, draft rounds, rookie contracts, roster/practice limits, deadline, tags, gameplay; Historical/Modern/Custom | In progress | `coach-eras.js`, `dynasty-rules.js`, historical archive | All-year rules tests, live historical checks | Deployed: NFL overtime, 2002–2025 openings. Pending: central NFL rules database, schedule/playoff/cap/FA/draft/roster limits per year and UI. |
| NF36 | Progression modes: AUTHENTIC, ALTERNATE HISTORY, SANDBOX; real records separate from simulated history; no forced outcomes in alternate history | In progress (settings only) | Historical rules, league engine | Mode tests, record separation tests | Mode setting saves in franchise setup; behavior not implemented yet. |
| NF37 | Optional NFL Commissioner Mode: rules, expansion, divisions, schedule, trades, multiple teams, playoffs, cap, draft order, league settings, overrides labeled | In progress (college base) | Existing alignment queue, league engine | Commissioner tests, override-label tests | College alignment presets/queue exist. NFL commissioner controls pending. |
| NF38 | Multi-team franchise control: single/selected/full/commissioner/CPU, switching teams without losing state, consistent transactions/finances/identities | In progress (settings only) | League state, CPU management | Multi-team save tests | Setting saves; control switching not implemented. |
| NF39 | Complete offseason: review, awards, retirements, coaching, contracts, tags, scouting, combine, FA, pro days, draft, UDFA, minicamp, OTAs, camp, preseason, cutdowns, regular prep; era calendar; automation | In progress (native base) | Native renew/draft phases, NF modules | Stage-transition tests, save tests | Native renew and draft phases exist; full staged calendar and automation pending. |
| NF40 | Weekly management: injury report, opponent scouting, practice, game plan, transactions, depth chart, development, media, contracts, league news; skippable | In progress (native base) | Native weekly advance, dashboard | Weekly workflow tests, skip tests | Native week advance and schedule exist; structured weekly workflow/UI pending. |
| NF41 | Original storylines from actual events, no forced outcomes, connected to commentary/media/morale/history | Not started | Event log, media, morale | Event-sourced story tests | Pending. |
| NF42 | Media Center: weekly newspapers, radio, power rankings, rumors, FA/draft/injury/coach/playoff/award news, highlight shows, actual events/stats, pixel studio, era-appropriate formats | In progress (native base) | Broadcast modules, league events | Media truth tests, live check | Broadcast/commentary/pregame exist. Expanded Media Center and weekly publications pending. |
| NF43 | Playoff picture and rooting guide: seeds, clinched, eliminated, remaining schedule, tiebreakers, scenarios, weekly guide, verified vs estimated labels | Not started | Standings, schedule, tiebreakers | Scenario tests, label tests | Standings and schedule shown in Franchise Central; scenarios pending. |
| NF44 | Historically appropriate Pro Bowl/all-star events, selection logic, formats, skills, recognition, career honors, play/sim, separate stats | Not started | Awards, stats, era rules | Selection tests, stat-separation tests | Pending. |
| NF45 | Franchise legacy: titles, appearances, conference/division titles, playoffs, winning seasons, records, retired jerseys, HOF, coaching/ownership/stadium/relocation history, greatest teams, browse seasons, droughts/dynasties | In progress (native base) | Native history, records, `nfl-franchise.js` | Legacy tests, multi-season history tests | Native `state.history` records championship results per season. Expanded legacy module/UI pending. |
| NF46 | Ring of Honor and Hall of Fame: honors, career achievements, franchise stats, awards, titles, retired numbers, legacy scores, eligibility, not automatic induction, stadium/museum/City View links | Not started | Legacy, stats, stadium | Induction tests, eligibility tests | Pending. |
| NF47 | All-time franchise teams from simulated history plus real historical all-time, championship, best-season and dream teams; existing all-time engine; playable exhibitions | In progress | Existing all-time engine, simulated history | All-time build tests, identity tests | Existing all-time engine covers verified historical teams. Simulated franchise all-time teams and comparisons pending. |
| NF48 | Franchise record book in Stats Central: game/season/career/playoff/team/coaching/awards/draft/trade/FA/championship, filters, actual events only | Not started | Stats Central, event history | Record-source tests, no-fabrication tests | Pending. |
| NF49 | Franchise settings menu: all listed settings plus presets CLASSIC, MADDEN CLASSIC, HEAD COACH, REALISTIC, HISTORICAL, OWNER, HARDCORE, SANDBOX; settings must affect gameplay/sim | In progress | `nfl-franchise.js`, deeper systems | Setting-effect tests, live UI check | All presets and settings save and validate in FRANCHISE SETUP. Only role authority/delegation and theme currently affect UI; most settings still need system wiring. |
| NF50 | Management automation: delegate contracts, FA, scouting, drafting, trades, depth charts, practice squads, training, staff, stadium, finances, tickets, media; same rules; classic gameplay not forced | In progress (foundation) | Per-system automation, delegation flags | Automation parity tests, CPU-rules tests | 13 delegation toggles save and lock depth-chart manual control. Automatic decisions pending. |
| NF51 | Long-term franchise testing: seeded 5/10/25/50-season runs for cap, rosters, picks, identity, contracts, FA, trades, development, regression, coaches, expansion, historical, playoffs, finances, records; CPU competitiveness; save migration/rollback | Not started | All franchise systems, native core | Seeded multi-season test suite, invariants, migration tests | Need build test harness after core contract/cap/trade/draft integration. |
| NF52 | Development priority order 1–22 and integration with existing historical/Career/commentary/Stats Central/customization; no duplicate systems | In progress | All above | Per-batch tests and roadmap review | Batch 1: inspection complete, role/settings foundation, roster/depth/contracts/cap read models, Franchise Central UI. Continue priorities 3–22 in small batches. |

## Recommended execution order

1. Finish historical data gaps that unlock all-time and franchise coverage: DII official archives, 49 unavailable playable college teams, missing K/P seasons, early 2000s FBS/FCS positions, 1998–2001 NFL handling.
2. Add player detail fields and a verified stats/awards pipeline; use them in era-adjusted ratings, all-time selection and Stats Central.
3. Build verified facescan reference registry, portrait coverage report and manual portrait editor.
4. Finish historical rules and alignment adapters (BCS, FCS/D2 brackets, recruiting/NIL/transfer/eligibility, schedule/calendar) and watch Coach Mode save/play stability.
5. Build native UI overhaul pieces on the Coach Mode Scorebug visual standard: League Rules pixel menus, Options organization, Franchise Dashboard, Customization Hub, Campus View/City View optional settings.
6. Build Stats Central, advanced uniform editor, advanced playbook editor, media hub and classic Madden-inspired franchise features as functional systems backed by real data.
7. Start menu music (v0.7.3) only after v0.7.2 items are finished, tested and polished.

## Where to resume

- Latest verified deployed stable build before current PR: merge `ef680c4d`, release `0.7.2`, live build `EF680C4D` (DII archive expansion + permanent roadmap). Earlier: PR #29 all-time engine, merge `fa980a48`, build `FA980A48`.
- Deployed DII archive batch: merge `ef680c4d`, live dashboard 3,550 college lineups, 85,200 college players, 412 all-time teams, 47 unavailable, all-time-roster list updated. Current batch: pixelated League Rules menu on the Coach Mode Scorebug visual standard with Galaxy backdrop.
- Current focus: Living Campus View and NFL City View. First batch adds `expansion/world-view.js`: optional OFF-by-default pixel canvas Campus and City worlds, 19 campus and 18 city buildings, 7 college and 6 NFL presets, existing-menu shortcuts, grid editor foundation, weather/day-night overlays, minimap, saved settings and native NFL facility upgrades.
- Next franchise batches (priority order): roster management (practice squad/IR/PUP/waivers), expanded contract and cap model (bonuses/guarantees/dead cap/restructures), trade center, free agency, scouting/combine/reports, draft presentation/trades, coaching staff/scheme fit, development/training camp, historical NFL rules, offseason/weekly workflow, owner/stadium/create-team/relocation/expansion, commissioner/multi-team, legacy/HOF/record book, long-term seeded testing.
- Always check `git status`, remote pull requests and live site before starting a new batch.

---

## 10. Complete Historical Football Universe assignment

This assignment is tracked in stable batches. OpenHands owns native UI, customization, League Rules interfaces, franchise dashboards, Campus View, City View and classic Madden-inspired presentation. This work owns the football database, identity, historical accuracy, simulation and shared data interfaces.

| Area | Status | Current batch and next work |
| --- | --- | --- |
| Historical roster coverage | In progress | Roster batch 2 added 11 official DII archives. Cache: 23 schools, 336 school-seasons, 37,793 players. Next: add more official DII/FCS/FBS archives, defunct/renamed programs and fill kicker/punter gaps. |
| Central player identity and duplicate validation | Not started | Reuse and extend `appearance.js` ID registry; connect college and NFL identities; add validators for duplicates, teams, ages and positions. |
| All-time teams | Deployed foundation | Four methods already exist in `all-time-engine.js` and all-time teams are tested. Next: strengthen position/era evidence and inspect rationale. |
| Accurate pixel faces | In progress | Existing ID-based portrait registry and fallback audit. Next: verified references and varied persistent appearance configurations; keep unverified appearances labeled. |
| Historical Coach Mode | In progress | Year profiles, CFP field size, overtime and roster preview exist. Next: BCS/FCS/D2 postseason and complete year-specific rules with League Rules integration. |
| Conference realignment progression | In progress | Year conference membership and custom conference queue exist. Next: frozen/dynamic progression options and unified membership use. |
| Historical draft classes | Not started | Next: authentic and dynamic draft class modes tied to college identities. |
| Historical recruiting | In progress | Native college recruiting exists; historical restrictions/classes need integration. |
| Ratings and CPU intelligence | In progress | Position-based estimates exist. Next: position-specific era-aware ratings, depth charts and CPU decision logic. |
| Living college/NFL universe | Not started | Next: simultaneous league simulation and shared player lifecycle. |
| Stats Central data | In progress | Current stats and coverage data exist. Next: game logs, season/career records and filters with documented interfaces. |
| Commentary/broadcast event data | In progress | Existing event commentary adapters. Next: verify every event links the correct player identities. |
| Historical moments | Not started | Next: verified rosters, scores, situations and rules for scenarios. |
| Testing/performance/docs | In progress | Node and Python tests pass for new archive cache; live build verified after each PR. Verify mobile/Chromebook performance. |

### Resume point for this assignment

1. Continue roster coverage with official archives for more DII and FCS programs. Verify each URL and season title with the importer; never invent players.
2. Build central player identity/duplicate validation on top of the existing persistent registry.
3. Continue in the requested development order through faces, historical rules, progression, draft, recruiting, ratings, CPU logic, universe simulation, Stats Central and scenarios.
4. Do not start v0.7.3 menu music. Keep native engine, controls, saves and pixel art unchanged.

---

## 11. Ultimate College Dynasty and Recruiting assignment

First batch: `expansion/recruiting-central.js` and `expansion/recruiting-central.test.mjs`. The module reads the existing shared native pool from `RBC27Recruiting`; it does not generate a second pool, invent prospects or directly edit rosters. Real actions open `RBC27RecruitScreen`.

| Step / area | Status | Current state and remaining work |
| --- | --- | --- |
| 1. Inspect existing recruiting and historical systems | Implemented | Reviewed native `RBC27Recruiting`, `RBC27RecruitCore`, `RBC27RecruitScreen`, `RBC27RecruitGems`, needs, visits, portal and pool fields. |
| 2. Shared prospect registry | In progress | Native shared pool already has persistent per-save prospect IDs, stars, bars, potential, state, preferences, board, scouting and suitors. Recruiting Central exposes a normalized read interface. Remaining: physical measurements, high school, rankings, class year and cross-college/NFL identity links. |
| 3. Recruiting Central interface | Implemented foundation | Pixel tabs: BOARD, NATIONAL, STATES, POSITIONS, RANKINGS, NEEDS, VISITS, PORTAL. Star/position/status/region/state filters and sorting. All actual actions open native screen. Remaining: direct board/offer mutations from this screen. |
| 4. CPU recruiting logic | Existing native foundation | Native CPU hours, suitors, visits, commitments, flips and portal logic are used unchanged. Remaining: deeper staff/scheme/facility factors and balance tests. |
| 5. Motivations and school interest | Existing native foundation | Native prefs (prestige, winning, playing time, home, stability, atmosphere), suitors and interest exist. Recruiting Central shows them. More detailed motivations and NIL need integration. |
| 6. Board and scouting | In progress | Board filter, scouting progress display, hidden potential display and native scouting actions via shortcut. Direct board priority and resource assignment need native-safe actions. |
| 7. Scholarships and roster limits | In progress | Shows native open scholarships and needs. Full scholarship accounting and warnings need a dedicated roster/scholarship layer. |
| 8. Recruiting actions and visits | In progress | Visits tab and remaining home games; actions open native screen with real hours, offers and visits. Dedicated visit scheduling UI pending. |
| 9. Commitments and Signing Day | In progress | Shows commitments, signed prospects and class rankings. Native Signing Day exists. Dedicated pixel Signing Day presentation pending. |
| 10. Historical recruiting integration | In progress | Portal tab respects the native era rule. Full year-specific recruiting calendars, limits, NIL and signing periods remain. |
| 11. Transfer portal and retention | In progress | Portal tab filters native transfer prospects and shows origin. Era-off message shown. Retention meetings and promises pending. |
| 12. Redshirts and eligibility | Not started | Native eligibility exists; dedicated UI and management pending. |
| 13. NIL and financial systems | Not started | Native budget fields exist; NIL management pending. |
| 14. Coaching staff and pipelines | Implemented | V0.12.0 adds recruiting coordinator and three regional scouts that drive native recruiting modifiers and evaluate real native pool prospects. Recruiting 2.0 pipelines remain in `rb_recruiting_v2`. |
| 15. Complete offseason | Not started | Native offseason stages exist; unified College Offseason flow pending. |
| 16. Prestige and facilities | Not started | Quick start program strength exists; dynamic prestige/facility integration pending. |
| 17. College-to-NFL tracking | Not started | Shared identity and alumni tracker pending. |
| 18. Recruiting history and legacy | Not started | Class history and coach legacy score pending. |
| 19. Long-term simulation testing | Not started | Seeded 5/10/25/50-season tests pending. |
| 20. Performance and polish | In progress | Screen is lazy-built, uses native data and capped 80-row rendering. Browser/mobile visual verification still needed. |

### Resume point for this assignment

1. Verify the Recruiting Central screen in a browser on desktop and mobile. Check tab overflow, state map labels, detail panel and that native recruiting opens and returns correctly.
2. Add native-safe board and priority actions, resource warnings, and scholarship accounting. Do not build a second recruiting engine.
3. Continue in requested order: signing rules and calendars, Signing Day presentation, transfers/retention, redshirts, NIL, staff pipelines, offseason, prestige, college-to-NFL tracking, legacy and seeded multi-season tests.
4. Keep OpenHands UI work separate. Expose data through `RBURecruitingCentral.snapshot`, `filterProspects`, `regions`, `stateIndex`, `rankings` and `needs`.

---

## 12. Complete Football Broadcast Experience assignment

First batch: `expansion/broadcast-event-data.js` with `broadcast-event-data.test.mjs`, wired into `broadcast-presentation.js` and `stat-commentary.js`. Existing scorebug and network renderers are preserved and expanded, not replaced. No copyrighted audio, logos, cloned voices or fake statistics are added.

| Area | Status | Current state and remaining work |
| --- | --- | --- |
| 1. Complete network presentation packages | In progress | Existing packages include ESPN, ABC, FOX, CBS, NBC, TNT, CW, USA, Flo, SWAC TV, NFL variants, classic eras and inspired SEC/Big Ten/ACC styles. Missing stand-alone SEC Network, Big Ten Network, ACC Network, Mountain West, NFHS and full distinct animations remain. |
| 2. Network-specific scorebugs | Existing + in progress | Multiple renderers and live score colors already exist. Need audit of size/position settings, penalties/red zone/timeouts and clipping. |
| 3. Touchdown presentation | Existing + in progress | Real scorer, yards and pass/run details are used. Event feed now records pass TD passer and receiver. |
| 4. Field goals and extra points | In progress | Real kicker, distance and result are in broadcast and commentary. Event feed tracks FG/XP stats and adds made/missed XP lines. Dedicated visual packages for all networks pending. |
| 5. Two-point conversions | In progress | Conversion events and stats recorded when called. Defensive return conversions pending. |
| 6. Turnovers and defensive plays | In progress | Interception, sack, fumble, pick-six, safety and fumble-recovery event data. Never guesses a defender. Blocked-kick recognition added. |
| 7. First downs and penalties | In progress | First downs exist; penalty recognition and neutral graphics added. Third/fourth-down, goal-to-go and accepted/declined/offsetting details need native result data. |
| 8. Complete pregame presentation | Existing foundation | Pregame module and skip flow exist. Segment expansion and game-type intros pending. |
| 9. College Gameday-inspired show | Not started | Original studio show using real weekly data pending. |
| 10. NFL weekly pregame show | Not started | Pending. |
| 11. Real-time commentary overhaul | In progress | Commentary uses native names, neutral fallbacks, cooldowns and many event types. Event feed now supplies accurate per-play data. Contextual and repetition audit continues. |
| 12. Network commentary styles | Existing foundation | Booth profiles and voices exist. Text/audio/OFF controls and volume/frequency settings need expansion. |
| 13. Live player statistics | In progress | In-game stat feed and `statLine` added with real passing, rushing, receiving, kicking and defensive lines. Full per-network placement UI pending; current strip covers NFL FOX layout. |
| 14. Replay system | In progress | Real replay candidates are recorded, not fabricated animations. Playback and network transitions pending. |
| 15. Injury presentation | Existing foundation | Injury scan and graphic exist. Event feed can record injury kind; detailed replacement and status display pending. |
| 16. Halftime show | Not started | Pending. |
| 17. Postgame presentation | Existing final graphic | Expanded player of game, leaders and special outcomes pending. |
| 18. Dynamic stadium atmosphere | Existing foundation | Stadium atmosphere module has crowd, audio and reactions; expanded visual assets pending. |
| 19. Stadium Pulse 2.0 | Existing foundation | Atmosphere responds to downs, score and rivalry. Event-feed integration and team-specific reactions pending. |
| 20. Team traditions | Not started | Pending original/authorized assets. |
| 21. Championship presentation | Not started | Pending. |
| 22. Broadcast customization menu | Existing foundation | Package, presentation, analyst, crowd and crowd volume settings exist. Size, position, replays, show toggles, motion and quality pending. |
| 23. Automatic network assignment | Existing native detection | Package selection and native scorebug detection exist. Era/rights-based automatic assignment pending. |
| 24. Testing | In progress | 97 related tests pass, including 3 new event-data tests. Browser, mobile and Chromebook visual checks pending. |
| 25. Development requirements | In progress | Event data was prioritized before visual polish. Docs, roadmap and workflows updated. Menu music remains postponed. |

### Resume point

1. Verify the live event feed and new penalty/blocked-kick/fumble straps in a real college and NFL game. Check stat lines and that new-game reset works.
2. Expand the existing player stat strip to supported network placements without blocking controls; use `RBUBroadcastEvents.statLine` and `liveStats`.
3. Complete missing network event treatments one at a time and test each package. Do not add unfinished packages in bulk.
4. Continue in requested order: pregame, weekly shows, commentary settings, replay playback, halftime/postgame, atmosphere and championship presentation.

---

## 13. Advanced Football Intelligence assignment

Native audit (2026-12-29): the upstream engine already contains shared CPU brain toggles (`cpuIdentity`, `cpuLearnsYou`, `cpuCoverage`, `cpuGameManagement`, `cpuClock`, `cpuScramble`, `cpuSmartFourth`, `cpuSidelineReads`), coverage and front modifiers, pursuit and run-fit logic, scrambling, two-minute clock logic, penalties, fatigue hooks and extensive roster/scheme data. The expansion builds on these hooks and does not replace the engine.

### Batch 1 — Coaching philosophies and situational football

Done in `expansion/playbook-system.js`, `expansion/broadcast-settings.js`, `expansion/patch-playbook-system.mjs` and tests:
- 10 offensive philosophies and 8 defensive philosophies, with old saved IDs migrated.
- Real controller inputs: quarter, clock, score margin, timeouts, field position (`gmlscrimmage`), down, distance and overtime.
- New situational modifiers for two-minute drill, four-minute offense, red zone, goal line, third and long, fourth and short, late deficit/lead, overtime, hail Mary and two-point tries.
- Settings modal now calls them CPU offensive and defensive philosophies and explains that they affect real CPU calls.
- Limit: philosophies are selected CPU styles, not automatic per-coach assignments yet. The module changes call selection only; native AI still runs routes, throws, coverage and tackles.

### Remaining batches

| Area | Status | Notes |
| --- | --- | --- |
| 1. Intelligent CPU quarterbacks | Existing native + follow-up | Native engine has read personality, safe pass arcs, lane checks, early scramble, throwaways and sideline reads. Need expose/test elite vs inexperienced behavior and tune via existing hooks. |
| 2. Realistic defensive intelligence | Existing native + follow-up | Coverage/front/blitz modifiers, run fits, pursuit and coverage parity exist. Cover 6, match coverage, disguised blitzes, spies and double teams need audit and supported adjustments. |
| 3. Offensive and defensive lines | Existing native + follow-up | Run fits and block ratings exist. Pass-rush moves, stunts, double teams, pulls, screen blocking and fatigue need audit and tuning hooks. Do not add cosmetic-only line systems. |
| 4. Player individuality | Not started | Traits must connect to real gameplay hooks; avoid card-only labels. |
| 5. Coaching philosophies | In progress | Batch 1 adds selectable CPU schemes. Per-team coach identity, recruiting/draft fit and historical documented tendencies pending. |
| 6. Situational football | In progress | Batch 1 adds play-call situations. Fourth-down decisions, two-point decisions and clock rules are partly native; need verification and UI/reporting. |
| 7. Advanced pre-snap controls | Existing native / not started | Native engine already has audibles in places; hot routes, motion, defensive adjustments and optional Settings toggle need engine audit and careful hooks. |
| 8. Realistic special teams | Existing native + follow-up | Native kickoff, punt, onside, fair catch, wind and block logic exists; era rules and accurate special-teams stats need audit. |
| 9. Penalties and officiating | Existing native + follow-up | Native penalty hooks exist. Need supported list, frequency setting, disable option, referee graphics and announcements. |
| 10. Fatigue, injuries, substitutions | Existing native + follow-up | Native fatigue and injury hooks exist. Need settings, recovery display, rotation opportunities and practice/test coverage. |
| 11. Dynamic home-field advantage | Existing native + follow-up | Stadium Pulse and dynamic crowd exist. Need document/native check of attendance, rivalry, rankings and noise limits. |
| 12. Difficulty and gameplay sliders | Not started | Build only over real engine knobs and settings. Need verify tuning override path before adding any slider. |
| 13. Film room and scouting | Not started | Use actual game and simulated stats only. |
| 14. Practice mode | Not started | Must not change franchise stats or saves. |
| 15. Gameplay stats connection | In progress | Broadcast event feed added in section 12. Stats Central integration for targets, drops, pressures, YAC and special teams pending actual event sources. |
| 16. Testing and balancing | In progress | Unit tests cover new call logic. CPU-vs-CPU simulation harness across teams, eras and presets still needed. |
| 17. Development requirements | In progress | Stable batches, docs, CI and live checks continue. Menu music stays postponed. |

### Resume point

1. Verify the new CPU philosophies and situational calls in live exhibition and dynasty games, including settings save and old-save migration.
2. Audit native modifiers for coverage/front/blitz and add supported defensive packages without changing user controls.
3. Check which engine tuning knobs are safe to expose for real gameplay sliders; do not add cosmetic sliders.
4. Build a CPU-vs-CPU simulation report tool using real engine simulations and recorded stats, then use it to balance philosophies and situations.

---

## 14. Ultimate Career & Superstar Mode assignment

Native Career Mode audit (2026-12-29): the upstream engine already has a large Career Mode. It includes Starting Signing Day, high school seasons and senior recruiting, character builder and archetypes, position groups and player traits, weekly schedule and NIL, coach trust, depth chart battles, practice drills and live field sessions, college seasons, transfer portal, draft declaration, combine, NFL career, awards, trophy room, retirement and coach transition. Do not duplicate these systems. Expand gaps through real hooks and clearly document engine limits.

### Batch 1 — Career Settings presets and real tuning

Done in `expansion/career-settings.js`, `expansion/career-settings.test.mjs`, `expansion/patch-broadcast-settings.mjs` and workflows:
- Pixel-styled CAREER SETTINGS menu from the Options screen.
- Presets: CLASSIC, ROAD TO GLORY, SUPERSTAR, REALISTIC, HARDCORE, SANDBOX.
- Real sliders: development speed, injury frequency, coach trust difficulty, recruiting difficulty, weekly activity cost.
- Real toggles: media and press conferences, NIL and endorsements, career events.
- Applies validated values to native `RBC27Tuning` career knobs from `RBC27Career.SHIPPED`, persists to `rbu-career-settings-v1`, supports reset, export and import APIs, and skips online matches.
- Limit: this batch changes existing supported Career knobs only. It does not add new career screens or change save data.

### Remaining batches

| Assignment areas | Status | Notes and next work |
| --- | --- | --- |
| 1–5. Starting stages, character creator, positions, archetypes, high school | Existing native + audit | Native career start, builder, positions, traits and high school flow exist. Verify all 8 starting options, historical starts, export/import of created players, and unsupported positions are labeled honestly. |
| 6–8. College recruiting, Signing Day, college career | Existing native + audit | Native senior recruiting, visits, offers, Signing Day, eligibility, bowls, championships and transfers exist. Check era-specific rules and modern NIL/transfer gating. |
| 9–13. Coach trust, practice, weekly schedule, development, personality | Existing native + in progress | Core systems exist and batch 1 exposes real tuning. Audit roster depth roles, weekly automation, training limits and personality/reputation coverage. |
| 14–18. Transfer, NIL, draft declaration, combine, draft night | Existing native + audit | Native transfer portal, NIL, draft and combine files exist. Verify draft logic, undrafted paths, team needs, trades, era rules and visual polish. |
| 19–22. NFL career, agents, contracts, free agency and trades | Existing native + audit | Native pro career and franchise finance systems exist. Agent coverage and trade/free-agency UI need audit. |
| 23–25. Control modes, sidelines, storylines | Existing native + audit | Player career and matchday files contain control and bench logic. Verify PLAYER LOCK, UNIT, FULL TEAM, SIMULATION and sideline simulation use real game logic. |
| 26–30. Media, rivalries, awards, legacy, trophy room | Existing native + follow-up | Native social, awards and trophy room exist. Need legacy score breakdown and media expansion if missing. |
| 31. Optional player home | Not started | Follow existing optional Campus View/City View module patterns. Keep it optional and connect only to real career functions. |
| 32–35. Injuries, historical careers, retirement, coach transition | Existing native + audit | Native injury, retirement, HOF and coach progression files exist. Verify historical start data, Hall of Fame voting, and non-reset coach transition. |
| 36–38. Career settings, UI, stats/records | In progress | Batch 1 adds settings presets. Native Career UI and stats exist; connect to Stats Central and verify persistent identity across stages. |
| 39–40. Testing and priority | In progress | Added 4 tests (93 related tests pass). Need simulated career paths across positions, starting stages, presets and save compatibility. |

### Resume point

1. Verify Career Settings in a live career: preset changes, slider persistence after reload, NIL/media toggles, and online guard.
2. Audit native Career start and builder for unsupported or missing features before writing any new UI.
3. Check whether a small runtime bridge can apply development/injury settings to other existing systems without touching saves.
4. Continue with the smallest real gaps from the priority list; never add cosmetic career menus.

---

## 15. Complete Game Audit, Optimization and Final Polish assignment

Audit date: 2026-12-29. Full report: `docs/AUDIT-2026-12-29.md`. Support docs: `KNOWN-ISSUES.md`, `HISTORICAL-DATA-COVERAGE.md`, `TESTING.md`, `SAVE-COMPATIBILITY.md`, `RELEASE-HISTORY.md`, `ENGINE-LIMITATIONS.md` in `docs/`.

### Audit evidence

- Baseline live parent: `24afdba` (release `0.7.2`).
- Node before the new regression: 147 tests, 136 pass, 11 skip, 0 fail. After the new regression: 148 tests, 137 pass, 11 skip, 0 fail. Python: 5 scripts pass.
- No secrets found. No `eval`, `new Function`, `innerHTML` or HTML injection found in expansion JavaScript.
- Cloud browser was unavailable. No real browser playthrough, screenshots, mobile, Chromebook or E2E tests were done.
- 12 tests need a built game directory; they run in the build workflow but skip in a plain local run.

### Authoritative feature register

| Feature | Status | Files | Dependencies | Known bugs / gaps | Tests | Remaining work | Last verified | Deployment |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Native engine preservation | VERIFIED | Upstream pinned SHA, `pages.yml` | Upstream `8ebdbef6` | Upstream drift risk | Build syntax checks | Keep pinned, verify after updates | 2026-12-29 audit | Live `24afdba` |
| All-time engine | PARTIAL | `expansion/all-time-engine.js` | Imported indices, appearances | Browser picker not checked | `all-time-engine.test.mjs` | Visual and small-program checks | 2026-12-29 | Live |
| Historical roster imports | PARTIAL | `historical-rosters.js`, importers, `official-college-rosters.json` | Official sources, build generation | Incomplete seasons, 6 D-II missing P/K, 0 complete seasons | Python suites, loader tests | More verified rosters, keep preview labels | 2026-12-29 | Live |
| Historical rules and conference alignment | PARTIAL | `dynasty-rules.js`, `coach-eras.js`, `coach-alignment.js`, historical patches | Native dynasty hooks | BCS/FCS/D2 brackets, full realignment pending | Node + Python tests | 2009 gameplay test, full rules UI | 2026-12-29 | Live |
| NFL Franchise Central | PARTIAL | `nfl-franchise.js` | Native NFL Coach Mode | No live franchise flow test | `nfl-franchise.test.mjs` | Cap, contract, trade and offseason checks | 2026-12-29 | Live |
| Campus View and City View | PARTIAL | `world-view.js` | Native menus, layouts | No touch/visual check | `world-view.test.mjs` | Browser visual, import/export tests | 2026-12-29 | Live |
| Recruiting Central | PARTIAL | `recruiting-central.js` | Shared recruit pool | No browser UI check | `recruiting-central.test.mjs` | Mobile and native action checks | 2026-12-29 | Live |
| Broadcast event data | PARTIAL | `broadcast-event-data.js`, `stat-commentary.js`, `broadcast-presentation.js` | Native commentary hooks | Event feed needs narrator audio on; fixed no-speech bug | `broadcast-event-data.test.mjs` | Silent record path when narrator off | 2026-12-29 audit | Audit batch PR |
| Broadcast graphics and networks | PARTIAL | `classic-broadcast.js`, `broadcast-presentation.js`, `broadcast-settings.js`, `player-stat-strip.js` | Native scorebug hooks | Missing SECN/BTN/ACCN/MW/NFHS; timing unchecked | `stats-voices`, `college-presentation`, `expansion` | Browser animation checks, missing packages | 2026-12-29 | Live |
| Coaching philosophies and situational calls | PARTIAL | `playbook-system.js`, `patch-playbook-system.mjs` | Native `RBDefense.passChance` | No CPU-vs-CPU balance run | `playbook-system.test.mjs` | Long-run stats, per-team identities | 2026-12-29 | Live |
| Career Settings | PARTIAL | `career-settings.js` | Native `RBC27Tuning` | Browser menu/reload unchecked | `career-settings.test.mjs` | Live preset test, mobile layout | 2026-12-29 | Live |
| Native Career Mode | PARTIAL | Upstream career files | Upstream engine | No full career playthrough | Upstream + smoke | Verify stages and stats persistence | 2026-12-29 | Native |
| Stats Central | NOT IMPLEMENTED | None unified | Native stats + event feed | No single menu | None | Build only from real events | Not verified | Not deployed |
| Gameplay sliders / trait / line controls | NOT IMPLEMENTED | Partial playbook tuning only | Native tuning hooks | Missing complete UI and verified effects | Playbook tests only | Audit hooks first, avoid fake sliders | Not verified | Not deployed |
| Practice mode, player home, Film Room | NOT IMPLEMENTED | Native career practice only; world view only | Native career / world view | No main-menu practice, player home or scouting report | None | Build optional real modules later | Not verified | Not deployed |
| Gameplay balance, difficulty, long simulations | NOT IMPLEMENTED | None benchmarked | Engine simulation | No data collected | None | Seeded simulation harness and benchmarks | Not verified | Not deployed |
| Browser E2E, mobile, Chromebook | NOT IMPLEMENTED | None | Browser automation | Tool unavailable | None | Browser tests and performance traces | Not verified | Not deployed |
| Save protection | PARTIAL | Upstream saves, local settings modules | IndexedDB/localStorage | No migration fixture test | Module validation tests | Browser reload/import/export tests | 2026-12-29 | Live |
| Menu music | BLOCKED by decision | None | Licensed/original audio | Postponed | N/A | Only after v0.7.2 polish | N/A | Not deployed |

### Bug triage and batch 1 changes

- P0 critical bugs found in static and automated checks: none.
- P1 major bugs confirmed by available tests: none.
- P2 fixed: broadcast events were dropped when speech synthesis was absent. Added regression test.
- P2 open: event feed needs narrator audio on. Add silent record path in a later batch.
- P3 open: 12 tests skip locally; stale docs fixed in this batch; browser/device checks missing; historical data partial.
- P4 open: visual polish and timing review not done.

### Next batches (priority order)

1. Fix silent event recording when narrator audio is off, with a native commentary patch test.
2. Add a save compatibility browser test using real native save import/export and reload.
3. Run built-site loader tests and a seeded long-run simulation benchmark.
4. Add browser E2E coverage for main menu, exhibition, settings, exhibition year picker and save reload.
5. Continue historical roster/rules completeness without weakening preview labels.
6. Finish missing broadcast packages and visual timing checks only after core audits pass.
7. Keep menu music postponed.




---

## 9. Living Campus View & NFL City View assignment

First batch: `expansion/world-view.js` and `expansion/world-view.test.mjs`. Both views are optional and OFF by default. The world opens existing management screens and never replaces native systems. Status values match the project status list.

| ID | Requirement | Status | Implemented / remaining work |
| --- | --- | --- | --- |
| WV1 | Optional Campus View / City View, OFF by default, instant traditional switch | Implemented | `expansion/world-view.js` stores `campusView:false` and `cityView:false` defaults in `rb_expansion_world_v1`. Native Options row `WorldView` shows ON/OFF and opens settings or the world. TRADITIONAL VIEW closes the world. No essential function is map-only. |
| WV2 | Pixel-art visual direction | In progress | Original procedural canvas pixel rendering: elevated top-down buildings with outlines and shadows, team accent roofs, roads, sidewalks, trees, flags, pixel fans/vehicles, rain/snow/fog, day/night overlays and pixel font. Detailed sprite atlases, seasonal decorations and construction visuals are pending. |
| WV3 | College campus layout | Implemented | 19 buildings in `campusBuildings`: stadium, operations, athletics, recruiting, indoor practice, outdoor practice, weight room, medical, academic, dormitories, dining hall, student union, team store, trophy museum, media, alumni, parking, entrance and student tailgating. 7 presets exist; all presets currently share the modular base layout with different stadium size and accent. |
| WV4 | NFL city layout | Implemented | 18 buildings in `cityBuildings`: stadium, HQ, GM office, ownership office, training, practice fields, scouting HQ, medical, draft war room, team store, media studio, Hall of Fame museum, fan entertainment district, restaurants, hotels, parking, transportation and championship plaza. 6 presets exist; modular base layout. |
| WV5 | Interactive buildings open native management menus | Implemented | Building panels show real team/record/facility data and action buttons. Campus: recruiting opens native `RBC27RecruitScreen.open("season")`; athletics/operations/stadium open `RBUDynastyRules.open()`. City: Franchise Central tabs for schedule, roster, contracts, setup, depth chart, home and standings; scouting, war room and Hall of Fame open native `RBC27ProLeague.franchise()`. No duplicate management data is created. Buildings without a dedicated system use the nearest real screen until their system exists. |
| WV6 | Campus and city customization | In progress | Move buildings on the 30x18 grid in EDIT LAYOUT mode; rejects out-of-bounds and overlaps. Rotate, undo, redo, cycle presets and reset visual layout keep facility progress. Road/sidewalk/tree/landscaping/banner/statue/parking/entrance editing and import/export are pending. |
| WV7 | Building upgrade system | In progress | NFL Weight/Training, Medical and Operations/Stadium levels read native `office(state).facilities[1,2,0]` (1-10) and change building drawing. Upgrade button calls native `RBC27FranchiseCore.upgrade(state,"facility",i)` using real coaching credits. College facility levels are visual only; no new bonuses invented. |
| WV8 | Stadium visual progression | In progress | Stadium drawing shows tiers, upper decks, lights, scoreboards and team ends based on native facility/preset level. Stadium Management integration, attendance sync, banners, field designs and in-game appearance are pending. |
| WV9 | Construction and renovations | Not started | Not started. No construction costs, timeline, scaffolding, crews, temporary restrictions or sandbox instant build yet. |
| WV10 | Living campus population | In progress | Lightweight pooled fans walk along the main path; count drops in low-performance and reduced-motion modes. Calendar/schedule-driven students, recruits, bands, buses, alumni and maintenance are pending. |
| WV11 | Living NFL city district | In progress | Lightweight fans and vehicles move through the district; count is capped and reduces in low-performance mode. Media trucks, team buses, tailgating groups, traffic queues and championship crowds are pending. |
| WV12 | Game-day transformation | Not started | Not started. No attendance/fan-support/opponent/importance-driven game-day transformation or rivalry intensity yet. |
| WV13 | Team arrival presentation | Not started | Not started. No bus arrival, tunnel or matchup arrival sequence yet. |
| WV14 | Campus recruiting visits | Not started | Not started. Native recruiting opens from Recruiting Center, but no visual tour, visit sequence or recruit panel yet. |
| WV15 | Signing day celebrations | Not started | Not started. No commitment announcements or National Signing Day event yet. |
| WV16 | NFL Draft war room | In progress | Draft War Room building exists and opens native NFL franchise screens; no scouts/boards/coaches scene or draft-night presentation yet. |
| WV17 | Free agency and trade events | Not started | Not started. No transaction arrival/press conference events yet. |
| WV18 | Weather and seasonal changes | In progress | Weather overlay cycles sunny, overcast, rain, fog and snow; `weatherEffects` setting disables it. Location probabilities, seasons, time-of-year and native weather reuse/sync are pending. |
| WV19 | Dynamic day and night | In progress | Morning, afternoon, sunset and night phases set sky overlay, lit windows, street/stadium lights. Kickoff-time synchronization and richer team-colored lighting are pending. |
| WV20 | Program growth | In progress | Preset stadium size and accent provide starting visual levels. Finances/prestige/facility-investment-driven campus growth and monuments are pending. |
| WV21 | NFL franchise growth | In progress | NFL facility levels reflect native investments; district growth from performance, support, market and ownership is pending. |
| WV22 | Team-specific architecture | Not started | Team accent colors are used in building roofs. Verified reference research and original per-team architecture are pending; no proprietary assets copied. |
| WV23 | Historical campus and city view | Not started | Not started. Era/historical stadium and city adaptation is pending. |
| WV24 | Franchise relocation integration | Not started | Not started. Relocation district updates and redesign are pending. |
| WV25 | Trophy museum | Not started | Not started. Buildings only shortcut to native/current history-related screens; no interactive trophy list with season/player inspection yet. |
| WV26 | Championship plaza | Not started | Not started. Plaza building exists visually; achievement-unlocked monuments are pending. |
| WV27 | Championship parades | Not started | Not started. No parade sequence yet. |
| WV28 | Rivalry week | Not started | Not started. No rivalry-week visual changes yet. |
| WV29 | Player and coach interactions | Not started | Not started. No selectable roster members with real identity panels yet. |
| WV30 | Personal coach office | Not started | Not started. No coach office interior yet. |
| WV31 | General manager office | In progress | GM office shortcut opens Contracts, Depth Chart and related Franchise Central tabs; dedicated interior and memorabilia are pending. |
| WV32 | Owner office | In progress | Ownership office shortcut opens Franchise Setup; dedicated owner interior and deeper finance/ticket/relocation controls are pending. |
| WV33 | Team locker room | Not started | Not started. No locker room interior or selection yet. |
| WV34 | Interior building views | Not started | Not started. No walkable interiors yet. |
| WV35 | Team store and merchandise | Not started | Not started. Store building exists visually and opens Home; merchandise and sales systems are pending. |
| WV36 | Fan entertainment district | In progress | Fan district and restaurants exist visually and open Home/Schedule; ownership revenue and fan satisfaction links are pending. |
| WV37 | Campus academic and player support | In progress | Academic center, medical, dining and dorms exist visually with existing-screen shortcuts; eligibility/development/recovery/recruiting effects are pending. |
| WV38 | World map and navigation | Implemented | Drag pan, mouse wheel zoom, two-pointer pinch zoom, arrow-key pan, +/- zoom, 0 reset, Escape close panel, building tap/click, minimap, quick bar, reset camera, preset, edit, settings and TRADITIONAL VIEW. High-contrast indicators and full touch-button alternatives pending. |
| WV39 | World editor | In progress | Editor foundation supports selecting/moving buildings on grid with bounds/overlap validation, rotation flag, undo/redo and reset; JSON import/export with safe validation, roads, decorations, landscaping and stadium surroundings pending. |
| WV40 | Team world presets | Implemented | 7 college presets and 6 NFL presets are selectable and saved; currently modular base layout with preset stadium level/accent. Unique layouts per preset are pending. |
| WV41 | World view settings | In progress | Saved pixel settings menu covers Campus/City toggles, default view, crowds, vehicles, weather, day/night, construction animations, championship celebrations, interiors, reduced motion, low performance, camera speed, zoom and graphics quality. Ambient sound is stored but no audio playback yet. Construction/interior/championship toggles are reserved for future scenes. |
| WV42 | Performance optimization | In progress | Lazy creation on open, requestAnimationFrame paused when closed/hidden, low-performance 150ms throttle, reduced-motion 200ms, capped agents, no external assets. Sprite atlases, cached static background, viewport culling and compressed textures pending. |
| WV43 | Save compatibility | Implemented | Validated `rb_expansion_world_v1` SaveField with defaults, layout validation, reset without losing progress and save/load tests. Migration tests for every legacy shape pending. |
| WV44 | Accessibility | In progress | Reduced-motion CSS and setting, aria labels/status, aria-pressed, focus-visible outlines, touch targets, keyboard navigation, traditional menu alternative. High-contrast indicator mode and interface scale pending. |
| WV45 | Development order | In progress | Steps 1-8 foundation implemented and tested. Steps 9-24 are partial or pending as listed above. Continue in this order before decorative extras. |
| WV46 | Development requirements | In progress | Original canvas art, native engine/screen reuse, no separate game, saves preserved, docs synced. Verify Chromebook/mobile performance and live deployment before announcing. |

### Resume point

- Next World View batches, in requested development order: (9) construction and renovation system; (10) stadium visual progression tied to stadium management; (11) deeper customization including roads, landscaping, banners, monuments and import/export; (12) calendar-driven population and game-day transformation; (13) weather/lighting synchronization; (14) recruiting visits and draft events; (15) trophy museum, championship monuments and celebrations; (16) coach/GM/owner office interiors and locker room; (17) historical and era environments and relocation; (18) editor import/export validation; (19) performance and accessibility refinements.
- Before every new batch: check `git status`, remote pull requests and live site. Run `node --test expansion/world-view.test.mjs` plus the other expansion tests. Verify the live build and asset before announcing deployment.
- Do not start v0.7.3 menu music until all v0.7.2 work is finished, tested and polished.
