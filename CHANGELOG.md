# Changelog

## Unreleased (branch `hist-appearance-batch3`)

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
