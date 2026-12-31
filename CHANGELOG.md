## V0.14.0 — Long Game, Playbook Designer, Community Hub and Game Studio

- Added `expansion/era-mode.js` (`RBUFootballEras`): six era cards for 2002, 2004, 2010, 2014, 2021 and 2026. Profiles use the real `RBUCoachEras` rules and `RBUDynastyRules` timeline, show archive coverage from `RBUNFLEraData`/`RBUCFBCentury`, open those archives at the selected year, apply yearly era rules to an active dynasty through `RBUDynastyRules.set`, and hand off to native Coach Mode with the selection saved.
- Extended `expansion/playbook-system.js` (`RBUPlaybooks`) with a Playbook Designer. Custom schemes store run, pass, deep, quick, play-action and option tendencies plus defensive pressure. They change the real offline `RBDefense.passChance` path, validate and clamp inputs, export/import as JSON, persist in the existing playbook save, and keep all preset behavior. Audit removed formation, coverage and front controls because the native hook would not consume them.
- Replaced the data-only Community Creations file with a working Community Hub (`RBUCommunityCreations`, alias `RBUCommunityHub`). It creates checksummed offline share codes for saved uniforms, playbooks, custom scenarios and ability packs, validates schema and size limits, rejects unsafe keys and duplicates, never executes imported code, stores imported items in a local library, and applies valid items through the real Uniform Designer, Playbook Designer, Historic Moments and ability pack APIs. Signed legacy storage is left untouched.
- Added `expansion/game-studio.js` (`RBUGameStudio`): five original pixel-style canvas templates (matchup, score, player card, championship, commitment), sanitized model inputs, deterministic star field, PNG preview/download, caption copy and native current-match score loading. It does not mutate game state.
- Explore Features now links Football Eras, Playbook Designer, Community Hub and Game Studio. Production workflow copies/injects the new scripts before the feature hub, runs `expansion/tests/long-game.test.mjs`, and release `0.14.0` is stamped.
- Audit fixes: Community Hub ability-pack validation now delegates to the real ability registry validator, so ratings, name length, ID length and tiers match the target engine. The 2026 Modern Era opens the NFL archive. Decorative playbook controls were removed. Clipboard status waits for the browser result. Long Game Studio ability lines fit the player card. Selected era borders update in place. The four new overlays are native modal dialogs, so Escape closes them and the game page stays behind the modal.
- Tests: `expansion/tests/long-game.test.mjs` has 12 tests. Existing playbook, feature-hub, ability, coaching, recruiting and upload integration checks pass with the new release label.
- Known incomplete scope: Football Eras is an entry/rules/archive hub, not full playable historical franchise saves for 2002-2021; expansion teams, uniforms, equipment and broadcast packages are not automatic. Playbook Designer changes CPU play-call probabilities only; route drawing, blocking assignments, option reads, motion and trick plays are not included. Community Hub is offline and supports uniforms, playbooks, custom scenarios and ability packs only; no online service, accounts, ratings, weekly features, roster packs or leagues. Game Studio makes posters and cards only; gameplay screenshots, hiding native canvas UI, replay cameras and highlight reels are not included. Advanced pre-snap controls, signature animations, Road to the Super Bowl, Commissioner Mode, dynamic rivalries, Ultimate Challenge Mode, coaching legacy, player legacies, Broadcast Director, expanded equipment and the Football Encyclopedia remain pending.

## V0.13.0 — Player Identity, Gamebreakers and Football Intelligence

- Added `expansion/ability-registry.js` with 101 abilities in five tiers (bronze, silver, gold, platinum, Gamebreaker), position groups from QB through K/P, physical and mental categories, 25 tendencies, five development traits, nine personalities, ten coaching ability definitions and 15 historical player presets.
- Extended `expansion/expansion-player-abilities.js` instead of replacing it: stable native-map IDs and automatic assignments stay intact; kicker and punter auto assignments, historical preset synchronization, deterministic identity (tendency, development trait, personality, physical/mental attributes, skill caps, confidence and fatigue), and two new Gamebreakers (Ice in His Veins, Clutch Kicker) were added. Six Gamebreakers now use native play events and match-scoped progress.
- Added functional native modifier hooks: pass.flightPace, ratings.releaseBurst, ratings.scrambleBurst, ratings.matchAttribute, blocking.resistance, run.interceptShare, run.pursuitTarget, run.readDelay, kick.sweep, kick.cpuDifficultyDistance, punt.landing and development.matchXp, alongside the existing ability modifiers. All 101 abilities are compared against an identical player without the ability in automated tests.
- Added `expansion/ability-settings.js` (persisted settings, Balanced default, five presets, effect/CPU scaling, practice testing gate) and `expansion/ability-editor.js` (player card tabs, ability assignment/tier editing, reset, validated JSON pack import/export). Explore Features links the editor; the native Options patch adds an ABILITIES row; Practice gets an ability-testing toggle and Gamebreaker reset; HUD and field markers respect the indicators setting.
- Added modal commentary/broadcast events when Gamebreakers activate or shut down. Fatigue, confidence and momentum now feed ability modifiers and match events, with independent settings toggles.
- Tests: new `expansion/tests/ability-system.test.mjs` has 12 tests covering registry completeness, 101-ability baseline comparisons, settings/presets/persistence, CPU strength, Gamebreakers, tendencies, historical presets, development traits and caps, wear/confidence/momentum, pack/import validation, editor and wiring. Existing ability tests were updated only for the intentional X-FACTOR to GAMEBREAKER designation rename.
- Audit fixes: practice-mode Gamebreakers now run through the real match lifecycle when practice testing is enabled; real receptions, rushes, sacks and kicks now accumulate fatigue workload; an attribute hook makes kicker and speed abilities effective outside College Dynasty recruit gems; active Ice in His Veins and Clutch Kicker deactivate with a shutdown call at game end; Gamebreaker effects are present in the player card; duplicate ability keys and unused tendency keys were cleaned up.
- Known incomplete scope: many of the 101 abilities share pooled modifier hooks rather than fully bespoke mechanics; custom activation requirements and icons are missing; full ten-tab player card, scouting reveal/combine flow, skill trees, chemistry/locker room, full substitution/wear AI, coaching ability trees, film-room game plans, dedicated practice drills, Career/Coach Mode progression, stadium-specific home-field pressure and season-specific historical variants. Tendencies change CPU modifiers and movement, not full play-calling decisions yet.

## V0.12.0 — Coaching staff: real staff, contracts, development and scouting

- Added `expansion/coaching-staff.js`, loaded by the Pages build and opened from Explore Features (COACHING STAFF) and the Coach Mode college dashboard (STAFF). Staff state is stored in the native save as `rb_coaching_staff_v1` through `RBC27.saveFields`; no separate localStorage pool is used.
- Staff room covers 14 roles: offensive and defensive coordinators, recruiting coordinator, eight position coaches (QB, RB, WR/TE, OL, DL, LB, DB, ST) and three regional scouts. Every coach has an age, overall rating, specialty, scheme tree, native trait, salary, contract length, XP level and mentor.
- Coordinators are adopted from and mirrored into the real native `gmlstafflist` maps (OC = position 102, DC = position 101) with salary, specialty, tree, contract, rating and staff id fields. Native aging, contract expiry and retirement at age over 65 are reconciled at season rollover; hires, firings, retirements and promotions add or remove the real native maps.
- Position coaches write weekly development XP into native roster player maps (`xp_gain`) and add a live `development.matchXp` bonus; staff XP levels update coordinator rating on the native map. The recruiting coordinator drives live `recruiting.seasonBudget`, `recruiting.userInterestGain` and elite `recruiting.visitLimit` modifiers; regional scouts evaluate uncommitted prospects in the real native recruiting pool by raising native `p.scout` to regional or exact report levels.
- Contracts and salaries: staff payroll is checked against a program budget, firings record buyouts, extensions raise salary and years, hiring spends real native `gmlcoach_credit` coaching credits, promotions raise salary and create coaching-tree history, and retirements can be voluntary at 60+ or forced. Eight coaching trees grant development and recruiting bonuses, with extra synergy for staff on the head coach tree.
- Tests: new `expansion/coaching-staff.test.mjs` covers native coordinator adoption and save fields, modifiers, weekly player/coach development, extensions, firings, hiring credits, salaries, promotions, retirements, rollover, scouting, save round trips, the pixel dialog and native RecruitCore integration. Pages and regression workflows run the test; Pages ships the script and bumps `EXPANSION_RELEASE` to `0.12.0`. Explore Features and Coach Mode dashboard tests cover the new entry points.

## V0.11.0 — Uploaded tools integrated and repository cleanup

- Cleaned the uploaded files at the repository root. Removed the unused archive downloads, old bug screenshots, one-off helper scripts, outdated patch files, stale root test and module copies, duplicate scaffold modules that used separate invented state, and unreferenced Madden reference snippets. The single build input `century-of-college-football-main.zip` stays at the root; `logos.js` moved to `expansion/logos.js`.
- Merged the uploaded jersey customizer into the existing `expansion/expansion-uniform-designer.js`: live helmet, jersey, pants, socks, stripe, numbers and facemask preview; team and design names; all six uniform types; seven color controls; saved designs on this device with load and delete; and the uploaded `'76 Creamsicle` and `Midnight Blackout` presets. The module keeps pixel styling, accessible labels, keyboard focus trapping, Escape close and its existing saved data key.
- Merged the uploaded GameDay show into the existing `expansion/expansion-college-gameday.js`: it reads the active stadium preview matchup or the next scheduled native game, shows stadium, weather, broadcast and stakes details, lets the user pick a headgear winner, validates and saves show segments with add and delete controls. Both tools open from EXPLORE FEATURES in the main menu instead of an unlinked floating dock, close on Escape and keep keyboard focus inside the open panel.
- Merged the uploaded save backup into the existing save and trophy modules. `expansion/save-management.js` adds validated `exportAll` and `importAll` backup codes scoped to game and Expansion keys so unrelated site data is not included or changed, and the Trophy Room adds SAVE BACKUP & TRANSFER with GENERATE EXPORT CODE and RESTORE SAVE FROM CODE. The build now ships `expansion-save-management.js` before the Trophy Room script.
- Removed standalone duplicate files that conflicted with existing systems: the floating dock loader, separate fake Road to Glory modal (native Career Mode, Career Settings ROAD TO GLORY preset and Recruiting 2.0 already own this state), standalone save/trophy modal, fake recruiting hub and modal, fake route-art overlay, fake studio recap, fake Madden overlay and duplicate ability and playbook data snippets. Existing native and Expansion abilities, play-calling and playbook modules stay the source of truth.
- Tests: 4 new integration tests in `expansion/uploads-integration.test.mjs` cover uniform presets, GameDay native schedule and stadium preview data, Trophy Room backup controls and build wiring; `expansion/save-management.test.mjs` adds scoped backup/restore validation tests; `expansion/feature-hub.test.mjs` adds Explore Features navigation tests. The Pages workflow runs the new tests, copies the moved logo and save-management scripts, and bumps `EXPANSION_RELEASE` to `0.11.0`. The regression workflow also runs the new integration tests.

## V0.10.0 — Recruiting 2.0

- Added `expansion/recruiting-v2.js`, loaded before `expansion/recruiting-central.js`, as a real state layer over the shared native `RBC27Recruiting` pool. It does not create a second prospect pool. Existing saves stay compatible: missing V2 state rebuilds from the native pool, and V2 lives in the native save as `rb_recruiting_v2` through `RBC27.saveFields`.
- Regional pipelines: six regions with tiers, points toward the next tier, your home region starting at tier 2, and weekly interest bonuses only for board and offered recruits. Commitments, official visits and signings add pipeline points; pipelines and class history carry across seasons.
- Scholarship offers: full offers count against open scholarships from the native pool, add interest, can close an immediate commitment or stay pending for weekly decisions, and appear as accepted offers when the native engine commits a player. Revoking an accepted offer releases the player. Board priority and weekly flips can pull committed rivals when you lead and have an active offer.
- Hidden potential and scouting accuracy: three 5-hour scouting levels with 40%, 75% and 100% accuracy ranges for potential, overall grade and hidden star grade. Verified reports reveal true potential, true stars and scouted traits and set native `p.scout` to 2; earlier levels keep partial native scouting. Public stars remain the native pool values.
- Official visits use the native weekly visit plan and home-game schedule, enforce the official visit limit and per-week slots, add interest, reveal full potential and feed pipelines when completed.
- Commitments and decommitments: weekly stability uses offer status, NIL support, pipeline tier, visits, priority, interest lead and transfer status. NIL funding stabilizes both user-source and native staff-source commitments. Unstable or neglected commitments can decommit, explicit releases work on user commitments, and releases update offers, NIL ledger, pipeline events and the native pool. Closing a commitment requires an open prospect that meets commitment bars or a rival commitment that meets the weekly flip edge; it cannot force an unready rival flip.
- Signing Day runs through the native engine after the portal and offer rounds. Shared Offer Day keeps the direct action behind the native Offer Day screen so the user makes offer choices; the action is available directly at the final offer round when Shared Offer Day is off. History records the class actually written to rosters, including class score, rank, size, blue chips, transfers, NIL and signees by pipeline. NIL entries for written signees become signed, pipeline signing points are awarded, half-written classes release failed signees, and the last eight classes are kept. After Signing Day the class lifecycle closes: board, offer, NIL, scout, visit and commitment actions return `SIGNING DAY IS COMPLETE` and the UI closes its action buttons for unsigned leftovers.
- NIL budgets: a program budget based on prestige and native recruiting resources, active offers reserve funds, signed and released ledger states account for money, NIL adds weekly interest and improves commitment stability, and withdrawals free budget. NIL offers add commitment stability support in the 2021+ era.
- Transfer portal integration uses the same shared pool, offers, NIL ledger and era rules. Portal entry and recruiting are off before 2018; offers to transfers are blocked in earlier eras. Era rules also expose the official visit limit, early signing period from 2017 and February signing period before it, plus a visible restrictions list. NIL is blocked before 2021.
- Recruiting Central now shows the NIL budget, pipeline table, NIL ledger with withdraw, Signing Day summary, current class, class history and recent events, plus prospect action buttons for board and priority, offer and revoke, NIL steps and clear, scouting, visit booking and cancellation, commitment close and release. Pixel style, data attributes and accessibility labels are kept.
- Tests: added 14 VM tests for the V2 state layer covering post-signing gating, written-class history, Shared Offer Day routing, readiness checks, staff-source NIL stability and board-only weekly bonuses, plus 2 native-core integration tests against the real upstream `RBC27RecruitCore` pool and a Recruiting Central V2 UI wiring test. The Pages workflow runs the tests, copies `expansion-recruiting-v2.js` before Recruiting Central, and bumps `EXPANSION_RELEASE` to `0.10.0`. The regression workflow also runs the Recruiting 2.0 test file.

## V0.9.0 — Player Abilities, X-Factors and delay-of-game officiating default

- Finished the existing ability system instead of adding a parallel one. Player identity now comes from the native player map: `rb_ability_id` is stored on the map and validated against the current occupant fingerprint, which excludes `teamid`, so gameplay instances, roster handles and the native profile resolve the same player across teams and modes while recycled maps or historical roster swaps cannot inherit stale abilities. Automatic assignments derive from native position ratings and update or remove stale auto entries when ratings change.
- X-Factor and Superstar rendering: the native player draw adds a large dark-outlined white X underneath X-Factors, turning red while their Gamebreaker is active, and a gold star underneath other gold/platinum Superstars. The native stat strip labels X-Factors with live progress and Superstars with a suffix.
- Native profiles draw a compact ability line in the native gap and show an ability card below the canvas with full ability names, descriptions, tiers/ratings, activation requirements, deactivation conditions and live progress. The four Gamebreakers are Unstoppable, Freight Train, Field General and Shutdown; pass-protection linemen remain Superstars without a Gamebreaker.
- Match state is scoped by native controller/match identity and cleared when leaving a match or entering online/practice. Native terminal ball states (`BALL_DOWN`, `BALL_INCOMPLETE`, `BALL_OUTOFBOUNDS`, `BALL_INTERCEPTED`, `BALL_SACKED`, `BALL_SAFETY`, `BALL_TOUCHDOWN`) close receptions, rushes, completions, sacks, interceptions, failed targets and coverage big plays; ability events are deduplicated per play. Offline effects reach both human and CPU players through ten shared `RBC27.modifiers` hooks already owned by the engine (receiver read is applied inside `expansion/catching`, with no second hook owner), and all modifiers, markers, HUD suffixes and progress events stay off in online and practice modes.
- Added native-map and play-state integration tests for identity and recycled maps, auto tiers, rating updates, shared modifiers, online/practice exclusion, coverage-stop deduplication, match reset, normal state-4/6/8 completions, failed targets, sacks, interceptions, coverage big plays, marker colors, and profile output. Existing ability and gameplay integration tests pass.
- Penalties: `realisticRules` defaults to false, so only delay of game is called by default. Delay of game keeps the play clock, referee cutaway, five-yard/half-distance enforcement and repeated down. All other pre-snap, live-ball, special-teams and grounding rules stay available behind the Realistic rules checkbox, and old penalty saves keep their other settings while adopting the new default until the option is enabled.
- Updated penalty tests for the default delay-only path and realistic-rules toggle, plus existing scoring/stat protections, league/era rules and live-ball family coverage.

## V0.8.9 — NFL front-office mechanisms against native state

- Added `expansion/front-office.js` and `expansion/patch-front-office.mjs`. Every mechanism reads and writes the native NFL league state (`teams`, `market`, `rbPickTrades`, `order`, `board`, `picks`, `phase`, `year`, `week`); all long-term front-office records live inside `rbDynastyIntel`. The native core patch adds a compensatory-pick aware draft clock and a live hook before each CPU draft pick.
- Fifth-year options: first-round picks are tagged when the native draft pick log is processed at the next season start. In the offseason after their third season, eligible first-round picks with one contract year left receive a real option offer. CPU clubs exercise for good young starters when the option salary fits the cap and decline for low production, age or price; the user club decides in the Dynasty FRONT OFFICE tab or through `exerciseFifthYearOption`. Exercising changes the native player's `years` from 1 to 2 and replaces `salary` with the option salary.
- Transition tags: CPU clubs can use one transition tender on a second expiring starter after the franchise tag, at a lower one-year salary than the franchise tender. The player stays on the native roster with `years=1`, real salary and tag metadata; tag logs, transactions and news record the move. The user club's expiring contracts stay under user control.
- Practice squads: CPU clubs store young eligible free agents in real practice-squad lists inside the league save (up to 16 players per club), remove them from `market`, age and expire them each offseason, and promote them to the active native roster when there is a hole, an injury without a healthy backup, or a depth opportunity. Full rosters release a reserve to waivers first. The user can sign and promote practice-squad players from the Dynasty FRONT OFFICE tab; `demoteToPracticeSquad` is also available.
- Waiver claims: CPU roster-limit trims, cap cuts, free-agency roster moves and practice-squad promotions place released players on a real waiver wire instead of straight into free agency. Claims run in reverse standings or draft order, require a position need or clear upgrade, and respect the 30-player limit and salary cap. Unclaimed players clear to free agency after one sync. A full waiver wire moves the oldest pending player to free agency instead of deleting his record. Duplicate placement attempts leave the roster untouched, and a club cannot claim its own waived player. The user can submit a waiver claim from the dashboard when the user club has priority and room.
- Compensatory picks: free-agent moves are recorded in a ledger when a player leaves one club for another (CPU signings plus moves made through native screens). Only true expiring free agents qualify; waived, cut and practice-squad released players carry ineligibility flags and do not earn a pick for the old club. At the end of the offseason, net losses award extra picks at the end of rounds 3–7, up to four per club and 32 league-wide. The patched draft clock inserts awarded picks after their round, and the native draft selects real prospects with them; future-year picks remain in `rbPickTrades`. The scaled shared-cap draft reserve also includes the salary cost of owned compensatory picks.
- Free-agency bidding: each week in the regular season and in the standalone offseason, CPU clubs evaluate the native market and expiring CPU players, bid on needs and upgrades with age-based contract years and native veteran salaries, and sign the winning bid when the cap and 30-player limit allow. The user's pending native market offer and the native offseason market window are respected. The signing API rejects retired players, expired market entries and salaries below the native minimum. Signings update the native roster, `market`, logs, transactions and the compensatory-pick ledger.
- CPU live draft-day trades: before each CPU pick, CPU clubs can swap the on-clock pick for a later current-round pick plus future picks from the next two drafts. The buyer must hold every pick, the package must meet the pick-value threshold, all validation happens before mutation, user clubs are never involved, and a pick is traded at most once. Trades update `rbPickTrades` so the patched `onClock` gives the new owner the pick, and the draft continues live. Trades are logged with transactions and news.
- Added seven deterministic unit tests for fifth-year options, transition tags, practice squads, waivers, free-agency bidding and compensatory picks, draft-day trades, the composite draft clock and state-integrity regressions (17 dynasty unit tests total). The composite draft schedule is cached between picks and invalidated by trades, phase or compensatory-pick changes; the local built-game simulation time dropped from 178s to 81s. The 20-season built-game simulation now asserts CPU free-agency signings, practice-squad signings and promotions, waiver claims, compensatory picks used in drafts, option exercises and declines, transition tags and multi-year draft-day trades; the save stays bounded. Native browser gameplay verification remains pending, and the formulas are deterministic league rules rather than an exact NFL collective bargaining agreement model.

## V0.8.8 — Expanded officiating engine: penalty lifecycle, league/era rules and score/stat protection

- Expanded the live officiating engine beyond phase 1. Dead-ball rules now include false start, offside, neutral zone infraction, encroachment, delay of game, illegal formation, illegal motion, illegal shift and too many players; live-ball rules add illegal contact, illegal hands to the face, roughing/running into the kicker, fair catch interference, kickoff out of bounds, illegal blocks/holding/illegal touching/kickoff formation, face mask, horse-collar, targeting, unnecessary roughness, unsportsmanlike conduct, illegal forward pass, illegal use of hands, ineligible receiver downfield and illegal touching alongside the existing holding, interference, grounding and roughing rules. Automatic first downs, loss of down, 4th-down turnover on downs and half-distance enforcement are computed in one engine. Running into the kicker is correctly 5 yards without an automatic first down; only roughing the passer/kicker and the other listed automatic-first-down fouls award one.
- Completed the live penalty lifecycle: pre-snap capture, eligible detection, visible yellow flag, accept/decline prompt, correct enforcement, native down/distance/possession/field-position update, reformation and resume. Two distinct rolls can produce genuine offsetting penalties, which cancel automatically and replay the down. Accepted penalties restore the pre-snap score, clock and active-player statistics, so a nullified touchdown cannot score twice or leave corrupted stat lines. Stat snapshots now cover the real native keys (including completions and interceptions) and are captured only when a flag is actually thrown, so clean snaps do no extra stat-map reads. Targeting carries an ejection flag where the league rules allow it.
- Added league and era enforcement profiles. NFL defensive pass interference is a true spot foul; NCAA uses a 15-yard cap, 10-yard defensive holding with automatic first down from 2022, and the 2026 10-yard offensive pass interference change; high school follows automatic-first-down limits, 15-yard pass interference from the previous spot and no separate offside/illegal-contact fouls; UFL has its own profile. Horse-collar and targeting availability follow NFL 2005/2013, NCAA 2008/2013 and high school 2009/2014 rule adoption years. CFL remains disabled until its field adapter is verified. League and era selectors are in the officiating dialog.
- Removed the duplicate legacy penalty hook from Intelligent Penalties. That module now supplies ratings-based risk only; the live engine is the single owner of rolls and reformation, so a snap cannot receive two independent penalties. The live engine now reads the actual throw target for defensive pass-interference spot enforcement and the actual end-of-run spot for face mask, horse-collar and other end-of-run fouls.
- Added a `patch-special-teams-penalties.mjs` bridge into the native kickoff file: a kickoff out of bounds records the yellow flag, referee announcement, broadcast event and history without double-awarding possession or field position.
- Split the Project Perfection roadmap into shippable milestones M0–M8 in `PROJECT_PERFECTION.md` and marked the remaining penalty work (CPU-possession penalties, live punt/field-goal kicks beyond kickoff out-of-bounds, targeting disqualification flow, in-game verification) as M0.1. Detection for many live-ball rules remains frequency- and risk-driven at the snap rather than event-specific; CPU-possession penalties and live punt/field-goal kicks remain open in M0.1, along with native browser gameplay verification. Unit tests pass. RBC Remake reference files are still absent from the workspace, so M1 stays blocked.

## V0.8.7 — Dynasty Intelligence: CPU franchises, depth charts and league storylines

- Added live CPU front-office management for the native NFL franchise save. CPU clubs fill missing starting positions from an active-player list (so native `C.fill()` sees true holes even when expired contracts remain on the roster), release excess reserves to stay at 30 active players, cut reserve salary and swap an expensive starter for a minimum-salary replacement when a 24-man roster is still over the cap, and remove duplicate records. The human club is not changed. CPU clubs also use one-year franchise tags on one expiring star (78+ OVR) when cap room allows, keeping the player off the draft market with a real new salary and contract year.
- CPU depth charts now change from real events. Short-term CPU injuries, poor offensive or defensive results, and rebuilding clubs giving young reserves a trial produce a new 24-slot lineup. A new `patch-cpu-depth.mjs` step hooks the native franchise core lineup so these CPU changes are used by the actual simulation, not only displayed. Depth overrides carry the season year and are ignored before the new season refresh, so stale lineups cannot run a week.
- Added conservative CPU-to-CPU trades in the middle of the season. Contending clubs, including hot-seat clubs still in the race, buy a proven veteran at a position that fits their team identity from a rebuilding or retooling club. The return is a draft pick one year out, or two years out for an elite 88+ OVR veteran. Trades use the native `rbPickTrades` pick ownership table, validate all inputs before changing state, keep both rosters legal, and never control the user club.
- Added weekly league intelligence: power rankings from actual wins, point margin and roster strength; team tiers and identities; coach hot seats based on record versus expected wins; and head coach, coordinator hire and job-opening tracking from native staff fields. Storylines generate from real save events: breakout growth, slow starts, Cinderella starts, injuries, trade rumors, rankings moves, MVP watch, draft classes, championships, franchise tags, records and Hall of Fame induction.
- Added records and history in the league save: single-season wins and points marks, championship counts, season history, yearly team tiers (shown as a season-trend table in the dashboard) and a capped Hall of Fame class chosen from retired players. Low-rated backups no longer qualify; induction needs 72+ OVR and a legacy score from rating and age. News, transactions, depth moves, trades and Hall of Fame entries are bounded so old saves do not grow without limit. Derived identities, old base snapshots and unused rumor/rivalry fields are not persisted. All intelligence state lives inside the native NFL league state as `rbDynastyIntel`.
- Added a pixel-styled DYNASTY dashboard with POWER, STORYLINES, CPU MOVES, COACHES and HISTORY tabs. Open it from the Coach Mode NFL DYNASTY tool or the DYNASTY tab in NFL Franchise Central. It uses textContent only, keeps keyboard and pointer events inside the dialog, and does not replace the native save system.
- Added unit tests for roster repair with native-style occupancy, cap swaps, depth overrides and stale-season guards, malformed trade inputs, trades and multi-year picks, franchise tags, rumors, storylines, staff tracking, finalization and the dashboard. Added a 20-season built-game test using the patched native `RBC27FranchiseCore`: 20 seasons, 17-game schedules with 6 division and 12 conference games per club, 260-prospect draft classes, 7 seeds per conference, [6,4,2,1] playoff rounds, legal 24–30 active rosters at season start, unique player IDs, no cap overages, stable ratings (about 82 average, 99 max), non-empty Hall of Fame and bounded save growth (about 300 KB). Native browser gameplay verification remains pending. Full coaching-staff contracts/trees, Recruiting 2.0, and remaining front-office mechanisms (transition tags, fifth-year options, practice squads, waivers, compensatory picks, live draft-day trades and free-agency bidding) are not added in this release; use the existing native systems for those areas.

## V0.8.6 — Challenges, booth review, intentional grounding and fair catches

- Added intentional grounding on live human-offense pass plays: a pressured passer who throws from the pocket without an eligible receiver near the landing spot is flagged automatically. Enforcement is 10 yards (or half distance) with loss of down; fourth down turns the ball over on downs at the enforcement spot. No accept/decline prompt, no challenge, and a toggle in the officiating dialog.
- Replaced the replay-review and booth-review stubs with real rule logic. Reviewable live flags (offensive/defensive pass interference, roughing the passer, illegal block in the back, defensive holding) can be challenged by the penalized human team. Overturned calls remove the penalty and keep the play; confirmed calls are enforced automatically. A failed challenge costs one timeout; a successful one keeps the timeout; two successful challenges award one extra challenge. Challenges per game (0–3) are configurable.
- Added automatic booth reviews for reviewable flags in the final minutes of Q2/Q4/OT (configurable 1–4 minutes), on scoring plays and on turnovers. Booth reviews never cost challenges or timeouts. A review notice shows the call and ruling, and review outcomes feed the penalty feed and engine hooks. Pending flags survive possession changes, and a confirmed review restores the penalized play's possession before enforcement. Reviewable calls are not video replays.
- Added fair catch on live CPU punts to the human returner: a FAIR CATCH button and the F key appear during punt flight, and the patched live-punt handler ends the play at the catch spot with no return yardage. Configurable in the officiating dialog.
- Added unit tests for review settings, challenge and timeout rules, booth triggers, grounding detection and enforcement (including fourth-down turnover), legal throwaways, live challenge and booth flows, fair-catch eligibility/signaling and the built live-punt patch. Native browser gameplay verification remains pending. CPU-offense live penalties and era-specific enforcement remain open; no new video replay playback was added.

## V0.8.5 — Live-ball penalties and flags

- Added live-ball penalties for the offline human offense: offensive holding, offensive pass interference, illegal block in the back, illegal formation, defensive holding, defensive pass interference and roughing the passer.
- A yellow flag is thrown on the field while the play continues. At the whistle, an accessible accept/decline prompt applies the penalty or keeps the play result.
- Accepted defensive fouls enforce yardage and automatic first downs; offensive fouls assess yardage from the previous spot and repeat the down. Penalty frequency and existing per-foul controls apply to live and dead-ball flags.
- Live penalty events feed the existing referee announcement and broadcast penalty feed. Practice merged from PR #51: native practice exit, Close Menu, keyboard isolation and safe formation resets.
- Unit tests cover live enforcement, automatic first downs, accept/decline and flag display. Native live browser verification and CPU-offense live penalties remain open.

## V0.8.4 — Practice controls and historical practice

- Practice now explains the existing team/season selectors and automatic Historic Moment start.
- Exit Practice uses the native exhibition quit action; Close Menu leaves the match open. Input events no longer bubble to the game's hotkey handlers.
- Applying a situation waits for a safe pre-snap state, rebuilds the native formation, and refuses mutation during live play. Automatic reset waits for the next formation. Native live-browser verification remains required.

## V0.8.3 — College football history and Historic Moments

- Integrated the uploaded MIT-licensed Century of College Football archive: 68,312 unique observed games, 1924–2024, with a searchable matchup and conference browser. No player names or scores are present in this archive.
- Conference realignment offers archive-year membership previews and queues safely mapped moves in Custom Rules; unsupported historical conferences or ambiguous schools block rather than guess. Native offseason scheduling still validates moves.
- Added twelve school-sourced team-seasons covering all seven college Historic Moments, with a separate Tua Tagovailoa lineup for the 2018 championship. Verified school and NCAA season lineups take priority over general provider imports; shared historical resolver for Exhibition and supported Coach Mode openings and corrected all-time player source pools.
- Play Moment verifies both native lineups, launches automatically and requests a native formation at the chosen situation. No silent current-roster fallback. Corrected Appalachian State and Georgia Rose Bowl start positions and the Alabama championship comeback scenario.
- Rosters are 24-slot selections, not full game-day depth charts; ratings, ages, timeouts and some snap clocks are estimates. Full historical schedules in franchise/career, exact period rules/stadiums, live objective tracking, and complete historical rosters for every division and year remain unfinished. Real gameplay requires browser testing.

## V0.8.2 — Play clock and referee cutaway

- Replaced the broken penalties overlay with a real modal dialog, with saved random flag frequency, play-clock controls and referee cutaway toggle. Failed opens retain the feature guide.
- Added 40-second default / 25-second optional visible pre-snap clock for supported offline ordinary human-offense formations. Expiry enforces delay of game (five yards or half-distance), repeats the down and requests a forced native formation at the new spot, resetting to 25 seconds. The clock stops on snap, pauses with the native pause menu and avoids practice, historical scenarios, CFL and online games.
- Added original pixel referee zoom-in and penalty explanation for dead-ball calls. Native gameplay/browser playtesting is still required.

## V0.8.1 — NFL historical data pack and dead-ball officiating

- Added an attributed nflverse factual data snapshot: 6,771 schedule records and 6,401 actual draft picks from 2002–2026. Explore Features → NFL History Archive offers season/team filters and past scores; Franchise Central links to the archive. Historical results remain separate from save results.
- Native historical starts in 2021–2025 use real 18-week schedules; this also works as those saves advance to 2026. The canceled 2022 Buffalo–Cincinnati game remains absent. 2002–2020 schedules and all draft classes are archive-only until the older 17-week and native draft pipelines are adapted.
- Includes the merged dead-ball penalty phase (false starts and encroachment, yellow flags and enforcement); live-ball penalties still pending.
- Kept the pinned game engine and original assets unchanged. Vitrilx bundles were reviewed by public Git metadata, not imported without permission.

## Unreleased — live dead-ball penalties, phase 1

- Wired false starts and defensive encroachment to the existing native `gameplay.beforeSnap` modifier: the snap has its adjusted line of scrimmage, down and distance before formation setup. Only live human-offense, offline ordinary plays are eligible; practice, Historic Moments, forced relineups and known CFL games remain unaffected.
- Added original animated yellow flag and penalty announcement, adjustable frequency and on/off, Explore Features → Penalties, and in-memory broadcast-event logging. One outcome per unique formation, with half-distance and defensive first-down enforcement.
- Added eight automated tests for enforcement, settings, scope, duplicate protection and flag display. Browser/native game tests remain required. Live-ball fouls, CPU simulated possession, accept/decline, actual referee sprites and season penalties statistics are not implemented in this phase.

## Historical NFL data import (fbgm)

- Added `expansion/import-nfl-fbgm.py` to selectively import NFL seasons 2002-2026 from the JenZiMiBruh/nfl-history-fbgm reference: per-team 24-player rosters with ratings derived from career overall ratings, plus team uniform colors and logo eras.
- Output is split into per-season files (`nfl-fbgm-rosters-YYYY.js/.json`) and a combined index (`expansion-nfl-fbgm-roster-index.js`); `expansion/imported-rosters.js` now reads the fbgm index and preserves provided ratings.
- Build workflow runs the importer, syntax-checks the index, and injects it into the game page.

## Historic Moments catalog expansion

- Added 5 iconic moments to the catalog: Super Bowl XLII Helmet Catch, Super Bowl XLIX Malcolm Butler interception, 2021 AFC Divisional 13 Seconds, 2018 Rose Bowl Georgia comeback versus Oklahoma, and 2018 CFP National Championship Georgia versus Alabama. The catalog now has 14 entries.
- All new entries are marked unverified where details are incomplete, matching the existing catalog policy.

## Practice Mode sandbox

- Practice Mode now has a Free Play Sandbox button that launches exhibition without changing franchise records, stats or schedules.

## Practice Mode historic moment drills

- Practice Mode now lists every Historic Moment and can open exhibition with that moment's teams and season where roster data exists.
- Free practice and scenario practice both track the local practice session count.
- Exact score, clock, down, distance and field position are still not injected into the engine.

## Historic Moments catalog and auto setup (batch)

- Added 5 historical moments to the catalog (Super Bowl LI, 2014 NFC Championship, 2005 Bush Push, 2013 Kick Six, 2007 Appalachian State at Michigan). The catalog now has 9 entries.
- Catalog entries remain marked unverified where details are incomplete.
- Historic Moments now stores the selected scenario in session storage and the exhibition year picker applies it automatically: it selects the scenario teams and season where roster data is available. Exact score, clock, down, distance and field position are still not injected into the engine; the preview bar shows the target game state.
- NFL historic rosters (2002-2025) continue to be generated by the existing import pipeline.

## Stadium game-preview panel

- Added `expansion/stadium-preview.js` dismissible preview panel in the exhibition room.
- Shows stadium, teams, weather and broadcast where available; missing data is labeled “Not available”.

## Trophy Room

- Added `expansion/trophy-room.js` Living Trophy Room screen reading scenario completions and a local championship log.
- Users can record championships.
- Trophy Room building is now interactive on Campus View.
- Linked from Feature Hub.

## Practice Mode foundation

- Added `expansion/practice-mode.js` Practice Mode screen that launches the existing Retro Bowl exhibition engine. Exhibition games do not affect franchise records, stats or schedules.
- Practice Field building is now interactive on Campus View.
- Practice session count is tracked locally.
- Custom down, distance, field position, score and time injection is not yet wired to the engine; documented as a limitation.
- Linked Practice Mode from the Feature Hub.

## Campus View navigation fix and centralized building registry

- Removed generic fallback routes that sent unrelated campus buildings to League Rules.
- Campus View now shows only buildings with working destinations: Football Stadium (game day), Athletics Office (league rules), Recruiting Center (recruiting) and Media Center (broadcast settings).
- Added a centralized building registry (`CAMPUS_REGISTRY`, `CITY_REGISTRY`, exported as `RBBuildingRegistry`) listing all planned campus and NFL city buildings with ID, name, level, route, availability, status, notifications and upgrade support.
- Buildings without an implemented feature are hidden from the interactive map until that feature is ready.
- Updated world-view tests for the new interactive building set.

## Silent broadcast event recording when commentary audio is disabled

- `stat-commentary.js` `nativeCall` now accepts an `audioOn` flag. When audio is off, it still records the play to the broadcast event feed and returns without speaking.
- `patch-commentary.mjs` calls `nativeCall` before the native commentary audio gate, passing the audio state, so recording happens even when commentary audio is disabled.
- Added a regression test covering the patch wiring and the audio flag.
- Remaining: browser verification of the live feed without audio.

## Historical Moments scenario framework (batch 1)

- Added `expansion/historical-moments.js` with a shared scenario schema and validation.
- Added custom scenario save, duplicate, delete, import and export helpers.
- Added What If scenario creation, cross-era rule resolution, completion and medal tracking, and single-elimination tournament setup.
- Added a starter catalog of historical moments. Entries are marked unverified where details are incomplete.
- Added `expansion/historical-moments.test.mjs` with 5 passing tests.
- Wired the module into the site build and script tags.

## Complete Game Audit batch 1: audit report and broadcast event fix

- Added an independent repository audit report (`docs/AUDIT-2026-12-29.md`) with status categories and evidence. Added separate support docs for known issues, historical data coverage, testing, save compatibility, release history and engine limitations.
- Replaced stale development status claims with a synchronized status page and added the authoritative audit register to `DEVELOPMENT_ROADMAP.md` section 15.
- Fixed a real broadcast event bug: `stat-commentary.js` returned early when browser speech synthesis was missing, so the event feed recorded nothing. Events now reach the feed without speech synthesis. Spoken calls still fail safely when speech is unavailable.
- Added a regression test that records a caught pass with no `speechSynthesis` object. Node suites after the new regression test: 148 tests, 137 pass, 11 skip, 0 fail. All 5 Python data/importer test scripts pass.
- No browser automation was available. No live gameplay, save reload, mobile, Chromebook or E2E test was done in this batch. Open issues and unverified areas are listed in `docs/KNOWN-ISSUES.md`.
- No P0 critical bug was found in static and automated checks. Remaining P2: the full event feed still depends on narrator audio being enabled through the native commentary patch.

## Career Settings presets over real Career Mode tuning

- Added `expansion/career-settings.js` and a **CAREER SETTINGS** row in the Options screen. It is a pixel-styled menu with six presets: CLASSIC, ROAD TO GLORY, SUPERSTAR, REALISTIC, HARDCORE and SANDBOX.
- Added five real tuning sliders: development speed, injury frequency, coach trust difficulty, recruiting difficulty and weekly activity cost. Also added media and press conferences, NIL and endorsements, and career events toggles.
- Settings change real native Career Mode values through `RBC27Tuning`, including practice and film growth, injury chance, coach trust gains and losses, scholarship and transfer thresholds, weekly activity energy cost, NIL offers and press availability. They do not edit saves, rosters or online matches.
- Settings persist on the device, reset to REALISTIC, and the module exposes validated export and import functions. The menu shows a plain note that these are real tuning values.
- Added tests for all presets, ranges, persistence, online guard and workflow wiring. Updated all update notes and added section 14 to `DEVELOPMENT_ROADMAP.md`.
- This is batch 1 of the Ultimate Career & Superstar Mode assignment. Existing native Career Mode already covers most career stages, creation, archetypes, recruiting, transfers, combine, draft, awards, retirement and coach transition. Remaining expansion work is tracked in section 14.

## Coaching philosophies and situational CPU play calling

- Expanded `expansion/playbook-system.js` to all 10 requested offensive philosophies: Air Raid, Spread, West Coast, Pro Style, Triple Option, Power Run, Pistol, Run and Shoot, RPO Heavy and Balanced. Added all 8 defensive philosophies: 4-3, 3-4, 4-2-5, 3-3-5, Multiple, Aggressive Blitz, Tampa 2 and Bend But Don't Break. Old saved playbook IDs move to the new IDs.
- The existing native `RBDefense.passChance` hook now applies situational football. It reads quarter, clock, score margin, timeouts, field position, power play, two-point tries and overtime from the real match controller.
- Added call adjustments for two-minute drills, four-minute offense, red-zone and goal-line snaps, third and long, fourth and short, late leads, late deficits, hail-Mary snaps, overtime and two-point tries.
- `RBUPlaybooks.readSituation` and `situation` return tags such as `red-zone`, `two-minute`, `four-minute`, `goal-line`, `hail-mary`, `overtime` and `two-point` for tests and future UI.
- The Broadcast Settings menu now labels these as CPU offensive and defensive philosophies and states that they change real CPU play-call tendencies. User controls, native routes, physics and saves are unchanged.
- This batch covers the coaching philosophy and situational football parts of the Advanced Football Intelligence assignment. Automatic per-coach schemes, player traits, line play, sliders, film room, practice mode and simulation testing remain tracked in `DEVELOPMENT_ROADMAP.md` section 13.

## Broadcast event data foundation with real player-safe events

- Added `expansion/broadcast-event-data.js`. It keeps an in-memory live event log from actual gameplay events shown by the broadcast layer and called by commentary. It does not invent players, change the engine or save fake statistics.
- Presentation and commentary records for the same play merge, so one touchdown is not counted twice. Each new game resets the event feed. Unknown players stay blank instead of guessing.
- Added event data for passes, catches, rushing attempts, touchdowns, sacks, interceptions, pick-sixes, field goals, extra points, two-point conversions, fumbles, penalties, blocked kicks, safety scores and fumble recoveries.
- Added live in-game stat totals for passing, rushing, receiving, kicking and defensive interceptions. `RBUBroadcastEvents.statLine` produces lines such as `1 REC | 47 YDS | 1 TD`, `1/1 | 47 YDS | 1 TD` and `1/2 FG`.
- Wired `broadcast-presentation.js` and `stat-commentary.js` to record these events. Added neutral penalty, blocked-kick and fumble-recovery graphics, extra-point made and missed commentary, and passer/receiver data on scoring snapshots.
- Exposed `RBUBroadcastEvents` data methods: `log`, `latest`, `liveStats`, `statLine`, `replayCandidates`, `summary` and `reset`. Replay candidates are real event records only; no fabricated replay animation is shown.
- Full network package completion, pregame and halftime shows, visual field goals and two-point overlays, replay playback and broadcast settings expansion remain tracked in `DEVELOPMENT_ROADMAP.md` section 12.

## Recruiting Central pixel dashboard and shared prospect data

- Added `expansion/recruiting-central.js`, the first Ultimate College Dynasty and Recruiting batch. It reads the existing shared native `RBC27Recruiting` pool and does not create a second prospect database or change saves.
- Added a pixelated Recruiting Central screen with tabs for Recruiting Board, National Prospects, US Recruiting Map, Position Rankings, Team Rankings, Roster Needs, Official Visits and Transfer Portal.
- Added filters for stars, position, commitment status, region and state, plus sorting by game class rank, your interest, stars or name. Prospect detail shows class ranks, your interest, an estimate with an explicit +/-12 uncertainty range, scouted ratings and hidden potential, motivations, top schools and transfer origin.
- Added a pixel US region and state map with prospect counts and commitment counts. Geography filters prospects, while native recruiting factors still decide interest and commitments.
- All recruiting actions open the native `RBC27RecruitScreen` for real board, offer, visit and scouting changes to actual rosters. The Transfer Portal tab respects the current era rule and shows a clear OFF message when the portal is not enabled.
- Added an Options row `RECRUITING CENTRAL` and connected the Campus View recruiting center to this screen. Rankings are game class ranks from the native pool, not real-world recruiting rankings.
- Historical recruiting rules, Signing Day presentation, full offseason flow and long-term simulation testing remain tracked in `DEVELOPMENT_ROADMAP.md` section 11.

## Historical Division II roster archive expansion 2

- Added 11 more verified official Division II school roster archives: West Florida, CSU Pueblo, Minnesota Duluth, Augustana, Emporia State, Washburn, Central Washington, Ashland, Wayne State, Missouri Western and Nebraska-Kearney.
- The official school cache now holds 23 schools, 336 verified school-seasons and 37,793 parsed players. The 11 new archives add 164 school-seasons and 18,519 players. Coverage spans 2006-2025 for the full cache; West Florida starts in 2014 and the Nebraska-Kearney archive starts in 2017.
- Each cached season comes from an official school Sidearm roster page with a matching season title. Players include names, positions, class, jersey, height, weight and hometown where the school publishes them. Six old archive pages stay rejected and recorded in the cache `errors` list; no partial or invented data was added.
- The build importer merges this cache into historical exhibition rosters and the coverage report automatically. `expansion/test-college-official.py` now checks at least 23 schools and at least 330 cached school-seasons.

## Optional Campus View and NFL City View foundation

- Added `expansion/world-view.js`, the first Living Campus View and NFL City View batch. Campus View and City View are both optional and OFF by default. The native Options menu now has a `WORLD VIEW` row showing ON or OFF; users can switch back to traditional franchise menus at any time.
- Added an original procedural pixel-art canvas world: elevated top-down buildings, roads, sidewalks, trees, shadows, animated flags, walking fans, moving vehicles, weather overlays, day and night phases and a compact minimap. No external assets are loaded and rendering starts only when the world opens.
- Added 19 functional college Campus buildings with 7 campus presets and 18 NFL City buildings with 6 city presets. Buildings open existing screens: Recruiting Center opens native recruiting, Athletics and Operations open League Rules, and NFL buildings open Franchise Central or the native NFL franchise screens.
- Added layout editor foundations: select and move buildings on a grid, rotate, undo, redo, choose a preset and reset the visual layout. Invalid or overlapping placements are rejected. Facility levels and football progress are kept.
- NFL facility levels read native `RBC27FranchiseCore.office(state).facilities`. NFL upgrades use native coaching credits and native effects. Campus facility levels are visual in this batch and do not add new football bonuses.
- World settings persist in the franchise save through `RBC27.saveFields` key `rb_expansion_world_v1`, with a localStorage fallback. Existing saves receive valid default layouts without changing finances, stadium data or facility upgrades.
- This batch covers the foundation, renderer, camera, basic layouts, shortcuts, persistence and NFL facility integration. Game-day changes, construction, interiors, office scenes, museums, historical environments and editor import/export remain tracked in `DEVELOPMENT_ROADMAP.md` section 9.

## NFL Franchise Central foundation, roles and real cap views

- New `expansion/nfl-franchise.js` adds the first Ultimate NFL Franchise, GM and Owner Mode batch. It reads the live native NFL league through `RBC27ProLeague.state()` and `RBC27FranchiseCore`; it does not replace the engine, saves or native screens.
- Eight starting roles (Head Coach, Offensive Coordinator, Defensive Coordinator, General Manager, Team Owner, Owner and GM, Historical Coach, Custom Coach), eight management presets (Classic, Madden Classic, Head Coach, Realistic, Historical, Owner, Hardcore, Sandbox), 13 delegation duties and franchise settings save per franchise slot. Role authority and delegation already control who can edit the depth chart; deeper settings are stored foundations for later batches.
- New pixelated Franchise Central dashboard in active NFL Coach Mode Options (`NFL FRANCHISE`): Home, Schedule, Standings, Roster, Depth Chart, Contracts, Salary Cap and Franchise Setup. It shows actual native records, division standings, remaining schedule, roster, unit ratings, real cap ceiling/payroll/space/draft reserve, current-contract future obligations, contract length/salary/remaining value, and warnings for over-cap or incomplete rosters.
- Depth chart page uses native starter/bench rules and updates the native lineup used by gameplay and simulation. Contract page states explicitly that guaranteed money and dead cap are not tracked by the native engine yet; no values are invented.
- Tests: new `expansion/nfl-franchise.test.mjs` covers roles, presets, delegation, save fields, real state views, cap/contract math, depth chart and pixel UI/entry checks. Both workflows run it; the Pages build copies the module and adds it to game HTML.
- The full 51-part franchise assignment is recorded in `DEVELOPMENT_ROADMAP.md` section 8 with remaining work.

## Pixelated League Rules menu on the Coach Mode Scorebug standard

- Restyled the full-screen League Rules menu (`expansion/dynasty-rules.js`) to the native Coach Mode Scorebug visual standard: RBUBoot pixel font, square pixel borders, beveled blocky buttons, gold active-tab state, pixel-styled selects and status text, and a Galaxy starfield backdrop.
- The style is injected once as `rbu-league-pixel-css` and scoped to `dialog.rbu-league-pixel`, so native game screens, controls, saves and the engine are unchanged. The menu keeps all ERA / RULES / CONFERENCES tabs, rules controls, alignment presets, move queue and rollback behavior.
- `expansion/dynasty-rules.test.mjs` now checks the pixel style, RBUBoot usage, pixelated rendering and Scorebug marker. Live dashboard after the prior DII batch: 3,550 college lineups, 85,200 players, 412 all-time teams and 47 unavailable playable teams.

## Historical Division II official roster archive expansion

- Added 7 official Division II school roster archives to `expansion/import-college-official.py` and the build cache: Colorado Mines, Slippery Rock, Shepherd, Minnesota State, Lenoir-Rhyne, Ouachita Baptist and Harding. Every cached season comes from the school's public Sidearm roster page and is accepted only when the page title matches the requested season.
- Refreshed `expansion/official-college-rosters.json`: 12 schools, 172 verified school-seasons, 19,274 parsed players. The 7 new archives add 93 school-seasons covering 2012–2025. Six requested pages were rejected or had no parsed players and are recorded in the cache `errors` list; no partial or invented data was added.
- The existing build importer merges this cache into historical exhibition rosters and the coverage dashboard automatically. `expansion/test-college-official.py` now checks at least 12 schools, at least 170 cached school-seasons and the 7 new school names.
- Added permanent `DEVELOPMENT_ROADMAP.md` covering every requested feature, dependencies, testing requirements and remaining work; `ROADMAP.md` links to it.

## Automated all-time roster selection engine and four selectable methods

- New all-time engine (`expansion/all-time-engine.js`): builds 24-player all-time lineups for every playable team that has enough verified historical players. It uses authored packs, imported college rosters and nflverse opening rosters. It covers 378 college teams and all 32 NFL clubs: 410 of 459 playable teams. The other 49 college teams stay unavailable because no verified roster data is loaded for them; the engine never creates fictional substitutes.
- Four selectable methods: `best-season` (best available single-season game rating with latest-season tie-break), `best-career` (most verified seasons with the team), `era-adjusted-greatest` (era-adjusted verified performance where loaded; otherwise distinct eras represented and available rating), and `custom` (user picks stored locally per team, with real verified auto-fill for empty slots). Each player shows the selected season and a qualification reason. Missing stats and awards are stated explicitly and are not invented.
- Exhibition integration (`expansion/exhibition-year-ui.js`): every playable team with a verified all-time pool now gets an ALL-TIME option. The picker has an ALL-TIME METHOD selector, shows each generated player's selected season and qualification reason, and includes a per-slot customizer for the custom method. Generated packs pass the existing native exhibition validator and use the persistent ID appearance registry.
- NFL club support: `expansion/nfl-history.js` now exposes the source club order so the engine can build all-time lineups for all 32 clubs (2002–2025 openings). NFL all-time packs keep their club ID and do not invent native team UIDs.
- Coverage dashboard (`expansion/build-historical-dashboard.mjs`, `expansion/historical-coverage.html`): reports 410 all-time teams and 1,640 generated method lineups (410 for each of the four methods), with 49 unavailable playable teams listed by reason. The master registry marks all 410 generated all-time teams; the single authored Georgia editorial pack is listed separately.
- Tests: new `expansion/all-time-engine.test.mjs` covers method IDs, missing-data rejection, method differences, custom pick validation, fictional-pick rejection and NFL club builds. Both workflows run it; the Pages build copies the engine, adds its script tag and generates the updated dashboard.

## Historical CFP postseason formats in Coach Mode

- Historical college postseason adapter (`expansion/historical-postseason.js`): the native 4-team College Football Playoff field (2014–2023) and 12-team CFP field (2024 and later) now follow the active Coach Mode season automatically. Rules advance with the dynasty: a 2014 start uses 4 teams through 2023 and switches to 12 teams when the dynasty reaches 2024. Modern 2026 starts, NFL Coach Mode, high school mode, exhibition games and online games keep their existing controls. BCS 1998–2013 bowl selection is still reference metadata and is not changed.
- Native playoff patch (`expansion/patch-historical-postseason.mjs`): `RBC27Playoffs` resolves the season's forced size before building or rebuilding the bracket, exposes `sync()` to repair a season built before the adapter selected the era format, and ignores the manual size cycle while a historical CFP format is locked. The Options GAMEPLAY playoff-size button is hidden while a historical CFP season locks the field.
- Dynasty Rules (`expansion/dynasty-rules.js`): the Era overview now says the 2014+ CFP field is selected automatically and that BCS bowl selection, FCS, Division II, recruiting, NIL and calendar formats remain metadata.
- Release version sync: `.github/workflows/pages.yml` sets `EXPANSION_RELEASE` to `0.7.2` for the native Options version label and the stamped website build, instead of the `0.1` fallback.
- Coach Mode verification: the live site was exercised through new college 2009 setup, save reload, bye-week advance, week advance, League Rules tabs and the Options Games Day/Gameplay pages with no JavaScript error and no crash reproduced. The earlier reported crash could not be reproduced in these paths.
- Tests: new `expansion/historical-postseason.test.mjs`; both workflows run it. Pages build applies the native patch and syntax-checks both patched files.

# Changelog

## Master team registry and historical coverage dashboard

- New master team registry (`expansion/import-master-teams.py`): merges the 427 native college teams, the 1998–2026 historical conference membership archive, and all 32 current NFL franchises into 756 permanent IDs (`cfb:<uid>`, `cfb-hist:<espn id>`, `nfl:<club>`). The registry includes 138 FBS, 142 FCS, 190 Division II, 254 Division III and 32 NFL entries; 297 college programs exist only in the historical archive and are marked not natively playable. Each team keeps historical names, abbreviations, year-specific conference and division observations, active seasons, colors, native state, rival and source list. Establishment date, stadium, uniform history and championship history are explicitly null until sourced.
- New build coverage report (`expansion/build-historical-dashboard.mjs`): generates `historical-status.json` from the actual registry, imported college and NFL indices, authored packs and the appearance registry. It reports 3,470 college lineups (83,280 players), 24 NFL seasons (768 club lineups, 18,432 players), 0 verified and 0 approximate portraits (101,712 generic fallbacks, 0 duplicate warnings), 1 authored all-time roster, and 0 complete seasons. Roster status stays Partial or Researching and every year remains locked from franchise release.
- Rebuilt `expansion/historical-coverage.html`: team search/filter by league and season, year-specific conference/division view, imported roster seasons, season coverage table with rules adapters, facescan coverage report, all-time completion, NFL coverage, rules matrix and the older 1998 school audit. No empty team, placeholder player or fallback face is counted as complete.
- Tests and build wiring: new `expansion/test-master-teams.py` checks permanent ID uniqueness, native merge, historical-only programs, null unknown fields and NFL club codes; wired into both workflows. Pages build generates the registry and dashboard after the existing imports.

## Historical college Coach Mode era rules and playoff formats

- Historical college Coach Mode overtime (`expansion/patch-college-overtime.mjs`): played and simulated snaps now follow the selected season's NCAA overtime rules. 1998–2018 allow a PAT kick through the second overtime, require two points from the third, and keep 25-yard possessions with no two-point shootout. 2019–2020 add alternating two-point tries from the fifth overtime. 2021–2026 keep the native current rules: PAT choice in the first overtime, two points required from the second, alternating two-point tries from the third. Rules advance with the dynasty season and apply only to college Coach Mode historical starts; modern 2026 starts, exhibition games and NFL Coach Mode keep existing rules.
- Era metadata (`expansion/coach-eras.js`): every supported year 1998–2026 has `overtime` (start yard line, PAT choice limit, forced two-point round, shootout round and summary), `postseasonFormat` (BCS 1998–2005 four bowls with top two meeting in one bowl; BCS 2006–2013 four bowls plus standalone title game and 10 teams; 4-team CFP 2014–2023; 12-team CFP 2024+ with 2024 conference-champion byes and 2025 top-four ranked byes), `fcsPlayoffFormat` (16 through 2009, 20 in 2010–2012 with 12 byes, 24 in 2013–2019 and 2021+, 16 in the COVID-19 spring 2021 season) and `d2PlayoffFormat` (16 through 2003, 24 in 2004–2014, 28 in 2015–2024, 32 in 2025+). Sources are cited in the file.
- Dynasty Rules (`expansion/dynasty-rules.js`): exposes `collegeOvertime`, `collegeOtPatChoice`, `collegeOtForcedTwo` and `collegeOtShootout` for the native adapter. The Era tab now shows the year's bowl/playoff, FCS, Division II, overtime and NIL details. The college rule policy stays automatic and reference formats remain metadata only; no year is certified complete, so historical college starts keep the ROSTER PREVIEW label.
- Coach Mode year picker (`expansion/patch-coach-year.mjs`): the start-year menu again shows ROSTER PREVIEW for every non-2026 college year and shows the selected year's bowl/playoff label and overtime rule with the roster import count.
- Tests: new checks in `expansion/expansion.test.mjs` across all years 1998–2026 and in `expansion/dynasty-rules.test.mjs` for era boundaries, season progression and inactive modes. Both workflows run them. Pages build applies and checks the new native patch.

## Deployed (PR #21, merge `04e081d`)

- Division II historical rosters: new source `expansion/import-college-official.py` parses official school athletic roster archives (Sidearm pages with season-verified titles) and caches them in `expansion/official-college-rosters.json`. Verified sources: Hillsdale (2008, 2012–2025), Grand Valley State (2006–2007, 2009–2010, 2013–2025), Northwest Missouri State (2008–2025), Valdosta State (2011–2025) and Pittsburg State (2011–2025): 79 school-seasons, 9,200 parsed players. Seasons not actually present are rejected because those sites serve the current roster for missing years.
- Importer: `import-historical-exhibition.py` merges complete official-school lineups only when CFBD/NCAA has no lineup for that school and season. Full position names (Running Back, Wide Receiver, Linebacker, Safety, etc.) and redshirt/full class names are now parsed. Result: 3,470 lineups (was 3,407); first playable Division II seasons 2006–2008. Division II lineups by year: 2006–2008 1 each; 2009–2012 2–3; 2013–2018 5–6; 2019–2024 3–5.
- Coverage report: `historical-roster-coverage.json` now has `officialCollegeSources` with per-season entries: year, team, division, source URL, players parsed, valid positions, missing positions, missing slots, complete flag and note. 73 of 79 school-seasons imported or already covered; 6 incomplete (missing P or K): Pittsburg State 2011–2012 and 2020, Valdosta State 2014–2015, Grand Valley State 2020. Northwest Missouri State 2008 page could not be parsed.
- Tests: new `expansion/test-college-official.py`; both workflows run it. `verify-imported-rosters.mjs` now requires 2006–2008 and audits appearances: 3,470 lineups, 83,280 players, 0 duplicate rosters, all fallback.

## Deployed (PR #20, merge `8b10f8d`)


- Player appearance registry (`expansion/appearance.js`): faces are assigned from stable player IDs, not names or list positions, and stay consistent between screens and seasons. Overrides live in a separate storage key (`rb_expansion_appearance_v1`) and survive roster updates; `setOverride` and `resetOverride` are ready for the face editor. Default faces are generic fallbacks, not verified likenesses.
- Historical NFL: fixed identical faces. `nfl-history.js` no longer sets `skin` by list index and now gives each player a distinct native portrait index per club (0–95) from their stable ID; native `portrait(p)` reads it. This removes the old `id % 8` repetition.
- Historical college: imported exhibition and Coach Mode opening rosters now use the same ID-based registry, so the same player keeps the same face across teams and seasons and each roster has 24 distinct visible faces. Authored 1998 packs keep their authored faces.
- Duplicate portrait audit: `RBUAppearance.audit` reports repeated visible faces per roster and counts verified, approximate and fallback appearances. `verify-imported-rosters.mjs` now audits every imported lineup: 3,407 lineups, 81,768 players, 0 duplicate rosters, all fallback (0 verified, 0 approximate).
- Branding: new `expansion/patch-branding.mjs` changes remaining user-facing "Retro Bowl Ultimate" text to "Retro Bowl Expansion" in the welcome message, settings credits, scrolling credits, display name and menu title. The upstream credits page still names the upstream mod for attribution.
- Tests: new `expansion/appearance.test.mjs` (5 tests). Both workflows run it.

## Deployed (PR #18, merge `aa579b6`)


- Historical college rosters: fixed school-name matching between NCAA history / CFBD names and native school names. A trailing "St"/"St." now resolves as "State" (Arizona St -> Arizona State, Michigan St -> Michigan State), and abbreviated NCAA names (Pittsburgh, Southern California, Miami FL, Alcorn, Central Conn. St., ETSU, NC A&T, Southeast Mo. St., St. Thomas MN and others) now map to their native schools. Miami (OH) no longer maps to the wrong school.
- Coverage gain from the fixed matcher (native division counts in `historical-roster-coverage.json`): 2013 177 -> 211 lineups, 2018 197 -> 217, 2022 204 -> 242, 2024 197 -> 231, 2025 367 -> 379. FCS coverage rises from 48–66 to 70–105 schools for 2013–2024; FBS 2009–2012 adds Pitt and Michigan State. 2004–2008 still have no complete lineups.
- Tests: new `expansion/test-historical-exhibition.py` checks school matching and non-matching pairs; both workflows run it.

## Deployed (PR #17, merge `59da7e3`)


- NFL historical rosters: fixed nflverse old club codes (BLT/BAL, CLV/CLE, HST/HOU, SL/LA) and added earliest complete regular-season week fallback per club. This expands selectable NFL Coach Mode start seasons from 7 (2016, 2019–2022, 2024, 2025) to 24 (2002–2025), 32 clubs each.
- NFL importer: same-week dual listings are excluded; reserve listings are ranked below active players; chosen week per club is written to `nfl-historical-coverage.json` and each season archive. No player or stat is invented.
- Tests: new `expansion/test-nfl-history-rosters.py`; `expansion-tests.yml` now runs stats-voices, college-presentation, dynasty-rules and the Python roster tests; Pages build runs the new tests and accepts NFL import years 2002–2025.
- Docs: release notes and historical requirements updated for NFL 2002–2025 coverage. 1998–2001 NFL seasons remain blocked (weekly rosters start in 2002; native league has 32 club slots).

## Deployed (PR #16, merge `bc6e71a`)

- Merge: rebased the scorebug, animation and booth work onto the newer remote `main` (`7a26715`). Kept remote main's upstream-artwork delegation, ESPN touchdown wing, CW/CBS/scoring packages, natural-voice guards and overlap protection; added the full per-network scorebug fallbacks, full-field scoring sweep, robotic-voice rejection, and two-person booth with analyst follow-ups.

- Scorebugs: rebuilt all network scorebugs from 2025 reference photos (ESPN blitz tower with white score cards, ABC/SEC/ACC/CFP blitz towers, CBS silver/possession bar, FOX black-strip panels, NBC rounded center-clock bar, CW, TNT, USA, FloSports, SWAC TV, Prime Video, Netflix, Big Ten, NFL variants).
- Animations: per-network touchdown, field goal and turnover cards, full-field scoring sweep, and score-change animation; per-network pregame intro style.
- Booth: removed the retired female AI clips from the repo and build; robotic/novelty/legacy desktop voices rejected; every network has a lead commentator plus a distinct color analyst who follows big plays with short reactions.

- Broadcast booth: removed the female AI studio clips; voices are male only (female and generic voices are rejected). Every network has its own booth preference, rate and pitch; changing network changes the next call.
- Pregame: Gunner Stockton line includes 14 games and reads "2,894 passing yards … 24 passing touchdowns … 462 rushing yards … 10 rushing touchdowns". Malachi Hosley is selected for Georgia Tech. Vivid team-colored cards replace the grey gradients.
- Scorebugs: new ESPN, ABC and SEC-inspired variants; earlier FOX, CBS, NBC, CW, TNT, Prime Video, Big Ten, ACC, USA, FloSports and SWAC styles kept.
- Tests: replaced the retired-clip assertions and added male-only, all-network booth, and stat-line tests.

## Deployed history (remote `main`)

- `67e45acf` Differentiate broadcast network scorebugs and analyst voices.
- `0d049fe` Float scorebug within safe area and refine featured-player hero layout.
- `f2b99d2` Refine modern broadcast score geometry and add studio analyst previews.
- `e871488` Improve broadcast visuals, verified pregame stats and live announcer profiles.
- `6688545` Add original college broadcast scorebug and motion presentation.
- `086edbf` Fix instant broadcast play-result timing and native captions.
- `1c0ebe4` Polish result graphics and resolve live player names.
- `c52245f` Add live broadcast graphics for non-scoring results.
