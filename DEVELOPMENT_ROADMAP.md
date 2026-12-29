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
| H4 | Historical Division II rosters and official school archives | In progress | School archive cache (`official-college-rosters.json`), Sidearm parser | `test-college-official.py`, roster verifier | 12 schools in cached official archive (172 school-seasons, 19,274 parsed players; 7 new D2 archives added with 93 school-seasons for 2012–2025 in the D2 batch) and 113 D2 teams in 2025 bulk. Expand to all 160 native D2 schools and historical-only D2 programs. Fill incomplete K/P seasons. |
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
- Next focus: verified player detail/facescan foundation, Options organization, Franchise Dashboard and Customization Hub; keep historical rules/alignment adapters moving.
- Always check `git status`, remote pull requests and live site before starting a new batch.
