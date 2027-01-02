# Master Feature Registry

Updated: 2026-01-02

> Current execution status: see `PROJECT_PERFECTION_STATUS.md`. This registry keeps the broad feature inventory. Where wording conflicts, the 35-phase checklist and `FEATURE_MATRIX.md` are newer.

## Core Modes
- Exhibition: Partially Functional
- Coach Mode: Partially Functional — V0.12.0 adds a native-backed coaching staff room (coordinators, recruiting coordinator, position coaches, regional scouts) with contracts, salaries, specialties, development, promotions, firings, retirements, extensions and coaching trees.
- Coaching Staff: Tested (native `gmlstafflist` coordinator maps, roster XP, recruiting modifiers and pool scouting; saved as `rb_coaching_staff_v1`; UI from Explore Features and Coach Mode STAFF)
- Football Eras, Playbook Designer, Community Hub & Game Studio: Tested in unit and local browser checks (V0.16.0: Playbook Designer Command Center with 14 offense systems, 11 defensive packages, live Game Plan simulator and Scheme Lab; V0.14.0: six eras with real rule/archive links, custom CPU scheme designer, offline share-code hub for uniforms/playbooks/scenarios/ability packs, canvas poster studio. Historical franchise saves, online hub and gameplay capture pending)
- Player Identity & Gamebreakers: Tested in unit/native-hook tests (V0.13.0: 101 abilities including 13 mental, six Gamebreakers, tendencies, development traits, personalities, caps, confidence/fatigue/momentum, historical presets, settings presets, card/editor/pack validation; native browser gameplay and several roadmap systems pending)
- Career Mode: Partially Functional
- Practice Mode: Partially Functional — V0.13.0 adds match-scoped ability testing toggle and Gamebreaker progress reset; dedicated drills pending

## Historical Football
- NFL 2002-2026: Partially Functional
- College (FBS/FCS/DII): Partially Functional
- Historic Moments: Tested (14 entries)
- Instant Classics: Not Started

## Gameplay
- Playbooks: Functional in V0.16.0 (pre-snap Playbook Command Center with 13 native-route concepts, staff pick, custom plays and route editor; CPU scheme designer with live game plan. Formations, blockers and coverage shells are not drawn)
- Playable Defense: Not Started
- CPU Intelligence: Functional in V0.18.0 (Football IQ: 10 offensive and 15 defensive schemes with team identities; CPU play-calling via native offense.call using scheme, situation, weather, roster talent, tempo and recent calls; scheme, repetition and halftime adjustments via native defense coverage/front/blitz hooks; CPU timeout logic; human fourth-down advice; scheme-fit development XP when the dynasty master exposes the user team. Local browser checks pass; production release check remains. True Coach Mode simulation jump-in, CPU fourth-down overrides, full individual box scores/records links and full broadcast/commentary integration remain open)
- Player Attributes: Partially Functional
- Trench Warfare: Not Started
- Special Teams: Partially Functional — live CPU punts to the human returner now support fair catch (button or F key) that ends the play at the catch spot; unit tests and the built live-punt patch check pass. Native browser test pending.
- Penalties: Tested in unit tests and local browser checks (V0.17.0: on-field referee flag throw, compact penalty card replacing the full-screen cutaway, tripping/chop block/blindside block/leaping, all penalty types on by default at frequency 15, 25-second default play clock with 20/25/40 options, version 2 settings migration. Human decision prompt needs a full browser drive; on-field targeting disqualification and production deploy remain open).
- Quarter length: Tested — 1, 2, 3, 5, 7, 10, 12 and 15 minute options in native Options and Exhibition, with the morale scale and save validation updated. Unit tests pass; a full 15-minute match was not played.
- X-Factor broadcast cards: Implemented and unit-tested — five match-owned roles, cards, markers, Vision hold control, roster picker and native skin-tone portraits. Live browser match check remains open.
- Weather: Functional in V0.18.0 for passing accuracy, kick distance, CPU run bias and human QB comfort, with indoor stadiums ignoring outdoor weather; ball security, traction, fatigue and visibility effects are not wired. Crowd noise drives away passing, QB comfort and false-start risk. Local browser and production checks pending.
- Fatigue/Injuries: Partially Functional — sideline panel reads real roster condition, injury status and projected starters built from roster ratings (not a native depth chart); progressive in-game fatigue, manual substitutions, depth-chart editing and injury timelines are not wired.
- Film Room: Functional in V0.18.0 (native player stat box, team stats, third down, red zone, drives, key plays, grades, Player of the Game, leaders, penalties, tracked tendencies and play-by-play; last finished game saved locally. Local browser and production checks pending)

## Presentation
- Broadcast Networks: Partially Functional
- Commentary: Partially Functional — network-specific booth voices, analyst follow-ups, player-name recognition, event feed and speech-only name normalization are unit-tested; live browser listening and timing checks remain open
- Stadium Atmosphere: Partially Functional
- Pregame/Halftime/Postgame: Partially Functional
- Replays: Not Started — officiating review decisions exist, but no video replay playback yet.

## Customization
- TeamBuilder: Not Started
- Uniform Designer: Implemented (local saved presets, live preview, Creamsicle and Midnight Blackout presets; opened from Explore Features)
- StadiumBuilder: Implemented in V0.19.0 for Coach Mode college and NFL (live synthetic browser checks; real played-game field and save reload pending)
- Roster Editor: Not Started
- League Creator: Not Started
- Rules Editor: Partially Functional
- Save Management: Tested (named slots, validation, full local backup export and restore; backup controls in Trophy Room)

## Living Universe
- Storyline Central: Implemented but Untested (foundation)
- World View: Partially Functional
- College GameDay: Implemented (reads current stadium preview matchup, headgear prediction and local show segments; opened from Explore Features)
- Recruiting 2.0: Implemented (regional pipelines, official visits, scholarship offers, hidden-potential scouting, NIL budgets, commitments and decommitments, Signing Day, transfer portal and era rules; real native pool state and native save field)
- Draft War Room: Partially Functional

## CFP Rankings Reveal
- CFP Rankings Reveal Show: Not Started
- Selection Sunday: Not Started
- Selection Committee Intelligence: Not Started
- Historical BCS/CFP Formats: Not Started
- Custom Playoff Sizes: Not Started
- Playoff Probability Projections: Not Started

## Football Television & Special Events
- College GameDay: Implemented (reads current stadium preview matchup, headgear prediction and local show segments; opened from Explore Features)
- College Football Final: Not Started
- Heisman Ceremony: Not Started
- College Football Awards Show: Not Started
- National Signing Day Live: Not Started
- Transfer Portal Special: Not Started
- NFL Draft Live: Not Started
- NFL Combine Coverage: Not Started
- NFL Honors: Not Started
- NFL Playoff Picture Show: Not Started
- Championship Media Week: Not Started
- Championship Celebrations: Not Started

## Football Television & Special Events (additional shows)
- College Football Final: Not Started
- Heisman Ceremony: Not Started
- College Football Awards Show: Not Started
- National Signing Day Live: Not Started
- Transfer Portal Special: Not Started
- NFL Draft Live: Not Started
- NFL Combine Coverage: Not Started
- NFL Honors: Not Started
- NFL Playoff Picture Show: Not Started
- Championship Media Week: Not Started
- Championship Celebrations: Not Started
- Schedule Release Show: Not Started
- Breaking News Network: Not Started
- Sports Debate Shows: Not Started
- Documentary and Legacy Specials: Not Started
- Television Network Hub: Not Started
- Historical Television Evolution: Not Started
- Interactive Presentation Controls: Not Started
- Television Event Engine: Not Started

## Game Modes, Challenges & Replayability
- Main Menu Redesign: Not Started
- Play Now 2.0: Not Started
- Historic Season Mode: Not Started
- Historic Moments 2.0: Partially Functional
- Rewrite History Challenges: Not Started
- Rebuild Challenges: Not Started
- Coaching Journey Mode: Not Started
- Career Mode Story Paths: Not Started
- Road to the Championship: Not Started
- All-Time Tournament: Not Started
- Fantasy Draft Mode: Not Started
- Expansion Franchise Mode: Not Started
- Owner and Athletic Director Mode: Not Started
- General Manager Mode: Not Started
- Spectator and Broadcast Mode: Not Started
- RedZone-Style Coverage: Not Started
- Two-Minute Drill Mode: Not Started
- Practice and Training Center: Not Started
- Skills Challenge: Not Started
- Rivalry Week Mode: Not Started
- Daily and Weekly Challenges: Not Started
- Achievements and Milestones: Not Started
- Personal Legacy and Trophy Room: Not Started
- New Game Plus: Not Started
- Challenge Creator: Not Started
- Replayability Settings: Not Started

## Player Equipment, Stadiums & Visual Authenticity
- Player Appearance Overhaul: Not Started
- Player Body Types: Not Started
- Helmet Customization: Not Started
- Facemask Customization: Not Started
- Visors and Eye Accessories: Not Started
- Arm and Hand Equipment: Not Started
- Leg and Foot Equipment: Not Started
- Additional Equipment: Not Started
- Equipment Editor: Not Started
- Authentic Player Equipment Database: Not Started
- Uniform Authenticity: Partially Functional
- Historical Uniform Evolution: Not Started
- Uniform Selection Screen: Not Started
- Authentic Stadium Database: Not Started
- Historical Stadium Evolution: Not Started
- Authentic Field Designs: Not Started
- Stadium Creator: Not Started
- Dynamic Stadium Crowds: Not Started
- Stadium Traditions: Not Started
- Dynamic Stadium Lighting: Not Started
- Improved Weather Visuals: Not Started
- Coaches and Sideline Characters: Not Started
- Locker Room and Facility Visuals: Not Started
- Player Cards 2.0: Not Started
- Era-Specific Visual Presentation: Not Started
- Main Menu and Galaxy Theme Polish: Not Started
- Visual Accessibility: Not Started
- Performance Optimization: Not Started
- Asset Management: Not Started

## Community Creations, File Sharing & Modding Tools
- Community Creations Hub: Not Started
- My Creations: Not Started
- TeamBuilder 2.0: Not Started
- Custom Logo Editor: Not Started
- Advanced Roster Editor: Not Started
- Historical Season Creator: Not Started
- Draft Class Creator: Not Started
- Recruiting Class Creator: Not Started
- Uniform Sharing: Not Started
- Stadium Sharing: Not Started
- Playbook Sharing: Not Started
- Historic Moments Creator: Not Started
- Challenge Sharing: Not Started
- League and Conference Creator: Not Started
- Complete Football Universe Packages: Not Started
- Broadcast Package Creator: Not Started
- Equipment Preset Sharing: Not Started
- Gameplay Sliders Sharing: Not Started
- Import and Export System: Not Started
- Share Codes: Not Started
- Discord Community Integration: Not Started
- Official Featured Creations: Not Started
- Online Community Catalog: Not Started
- Creation Compatibility Checker: Not Started
- Creation Preview: Not Started
- Creator Attribution: Not Started
- Modding Documentation: Not Started
- Save Management and Backups: Partially Functional
- Security and Moderation: Not Started
- Free Infrastructure Strategy: Not Started
- Community Creation Interface: Not Started

## Multiplayer & Online Football Universe
- Multiplayer Technical Audit: Not Started
- Multiplayer Main Menu: Not Started
- Local Multiplayer: Not Started
- Online Head-to-Head: Not Started
- Private Friend Lobbies: Not Started
- Quick Match: Not Started
- Competitive Online Mode: Not Started
- Online College Dynasty: Not Started
- Online Dynasty Historical Support: Not Started
- Online NFL Franchise: Not Started
- Historical Online Franchise: Not Started
- Online Coaching Careers: Not Started
- Online Player Career Feasibility: Not Started
- Commissioner Tools: Not Started
- League Advancement System: Not Started
- Multiplayer Scheduling: Not Started
- Online Recruiting Battles: Not Started
- Live Multiplayer NFL Draft: Not Started
- Online Trades and Free Agency: Not Started
- Multiplayer Television Events: Not Started
- Spectator Mode: Not Started
- Online Tournaments: Not Started
- Community League Presets: Not Started
- Asynchronous Multiplayer: Not Started
- Connection and Latency Handling: Not Started
- Match Reconnection: Not Started
- Multiplayer Fair Play: Not Started
- Privacy and Community Safety: Not Started
- Match History and Multiplayer Records: Not Started
- Multiplayer Trophy Room: Not Started
- AI Practice Opponents: Not Started
- Free Infrastructure Strategy: Not Started
- Offline Compatibility: Not Started
- Development Phases: Not Started

## Practice Mode 2.0
- Practice Setup Screen: In Progress
- Practice Types: In Progress
- Situation Editor: In Progress
- Practice Pause Menu: In Progress
- Play Repetition: In Progress
- No Broadcast Commentary: In Progress
- Practice Facilities: Not Started
- Advanced Quarterback Practice: Not Started
- Defensive Practice: Not Started
- Playbook Laboratory: Not Started
- Practice Analytics: Not Started
- Unlimited Practice Settings: Not Started
- Coach Mode and Career Mode Integration: Not Started

## Status Legend
- Not Started
- In Development
- Partially Functional
- Implemented but Untested
- Tested
- Verified on Live Deployment