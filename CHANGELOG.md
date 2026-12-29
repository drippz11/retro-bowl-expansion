# Changelog

## Unreleased (branch `broadcast-on-main`, based on remote main `7a26715`, not yet pushed or deployed)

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
