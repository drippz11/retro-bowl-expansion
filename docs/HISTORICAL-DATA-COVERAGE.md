# Historical data coverage

Updated: 2026-12-29

This document summarizes coverage claims already recorded by the build and importers. The audit did not re-export the full dashboard or independently recount every source record. Treat the numbers below as build-report figures until `historical-status.json` is regenerated.

## Source policy

- Imported data comes from official NCAA, school archive, NFL and nflverse/CFBD sources listed in the importer files and existing docs.
- Missing historical players are not invented.
- Generic generated portraits are not claimed as verified facescans.
- Imported lineups are labeled with their completeness status. No season is certified complete.
- Fictional high school content and real historical data must stay separate.

## Current reported coverage

From the existing build reports and changelog:

- College lineups: 3,470 school-seasons, about 83,280 parsed players.
- NFL historical seasons: 24 seasons (2002–2025), 768 club lineups, 18,432 players, 32 of 32 clubs for reported seasons.
- Official Division II archive: 23 schools cached, 336 school-seasons, 37,793 parsed players. 79 school-seasons across authored D-II schools. Six school-seasons are incomplete because a P or K is missing.
- All-time engine: 410 generated teams (378 college and 32 NFL) across four methods, 1,640 generated method lineups. 49 playable college teams have no verified roster data and remain unavailable.
- Verified facescan portraits: 0 verified and 0 approximate. Portraits use generic fallbacks from the appearance registry. Duplicate warning count reported as 0 after the profile key fix.
- Certified complete historical seasons: 0.

## Rules coverage

- College postseason adapter covers 4-team CFP for 2014–2023 and 12-team CFP for 2024+. BCS bowl selection, FCS and D-II bracket adapters are still incomplete.
- Every year from 1998–2026 has metadata for bowl/playoff, FCS, D-II and overtime rules in `expansion/coach-eras.js`.
- Historical college starts keep the `ROSTER PREVIEW` label where rules or rosters are incomplete.
- 2009 SEC and Big 12 presets exist. Conference realignment is not complete for every historical season or every screen.

## Main files

- `expansion/historical-rosters.js`
- `expansion/imported-rosters.js`
- `expansion/historical-exhibition.js`
- `expansion/official-college-rosters.json`
- `expansion/historical-1998-d2-membership-leads.json`
- `expansion/import-*.py`
- `expansion/build-historical-dashboard.mjs`
- `expansion/historical-coverage.html`

## What must be done before removing a PREVIEW label

1. Confirm every required roster position and starter slot from a source that identifies the players.
2. Confirm team, season, position and player identity with no duplicates.
3. Apply the season's conference membership, postseason format and eligibility rules.
4. Confirm imported stats are source-backed and not estimated.
5. Keep generic portraits labeled generic unless a verified permitted reference exists.
6. Record the audit in the coverage report.
