# Data packs and third-party source review

## Game-pack decision

Reviewed the metadata of [Vitrilx commit d93af85](https://github.com/vitrilx/vitrilx.github.io/commit/d93af85d4586fcf26bc9a233aba7dcb4164f9fd5). The commit adds 20 opaque .rbcpack files. The referenced repository contains 586 game packs, totaling 86,512,130 bytes; no redistribution license was identified. No pack contents or third-party game assets were imported. The Expansion JSON-manifest importer is not compatible with this binary format. Preserve the pinned engine and existing save schemas. Future swaps require provenance, permission, format validation, rollback and save compatibility tests.

## NFL historical data

Source: [nflverse-data](https://github.com/nflverse/nflverse-data), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Schedule data by Lee Sharpe; draft facts via Pro Football Reference as credited by nflverse.

- [Schedules](https://github.com/nflverse/nflverse-data/releases/download/schedules/games.csv.gz): SHA-256 `6a2ea70a815364f773d3575664c5fb7de90c3c2b0180f7c557722752be20ad6f`.
- [Draft selections](https://github.com/nflverse/nflverse-data/releases/download/draft_picks/draft_picks.csv.gz): SHA-256 `5519f3319d625d5a2ef33bb481f11b456f2c5c93e8419c9cf1d5c6ef47f19f36`.

The snapshots are filtered to 2002–2026, normalized and reduced to factual fields. 6,771 fixtures (including postseason), 6,401 selections. Unplayed games have null scores. Use the source files and `expansion/import-nfl-era-data.py` to reproduce the snapshots; the Pages build compiles them into a browser data pack.

The archive supports all 25 seasons. Actual regular-season schedule injection is compatible with the native 18-week franchise calendar only for historical starts from 2021–2025, and progression through 2026. The 2022 canceled game is not fabricated. The archive includes real postseason scores and real draft picks; neither those scores nor draft classes are automatically injected into saves. Older native season lengths, authentic historical postseason rules and verified historical rosters still require separate engine/data work. Existing save calendars are not overwritten.

### College football historical data (V0.8.3)

- The user-added `century-of-college-football-main.zip` remains the archive build input. See "Century of College Football" in Imported pack review below for its contents, license and reuse limits.
- `expansion/data/college-moment-rosters.json`: factual season roster fields extracted from official school athletics rosters/record books for Texas, USC, Notre Dame, Boise State, Oklahoma, Michigan, Appalachian State, Alabama, Auburn, and Georgia. Every entry retains its specific source URL. Only factual names, positions, class, and numbers are included; no photos, artwork, copied biographies, or third-party game assets. Gameplay lineup selection and ratings are original estimates.

## Imported pack review (2026-12-31)

### Scope and status

Only `century-of-college-football-main.zip` is in the current tree. `RetroBowlNIL-main.zip`, `cfbfastR-main.zip` and the four `madden-abilities` files are not in the current tree. Cleanup commit `9437662` (V0.11.0) removed them. This review read them from parent commit `9437662^` without restoring them. No removed pack is loaded by the game; only derived Century archive files ship with the game.

| Pack | In current tree | License or rights found | Decision |
| --- | --- | --- | --- |
| Century of College Football | Yes | MIT, Copyright (c) 2024 JacobH140 | Reuse as the active archive build input. Keep it read-only. |
| RetroBowlNIL | No | BSD 2-Clause, Copyright (c) 2026 mike9k1; base-game rights not shown | Study game-balance ideas only. Keep the bundle and its base-game code out of the project. |
| cfbfastR | No | MIT, Copyright (c) 2021-2026 cfbfastR authors, for the R package | Use as an offline reference and import source. Do not add R or live API calls to the game. |
| Madden ability files | No | No license file or header found | Do not reuse or restore. Keep only clean-room trigger ideas. |

### Century of College Football: reuse as the archive build input

- Source: `century-of-college-football-main.zip`, 555,183 bytes, SHA-256 `56049185254405e04ce4fd2690de9fb2dc9d68a677491ed32229a405b5b0a521`.
- Contents: MIT `LICENSE`, `README.md`, `all_cfb_games_1924_2024.csv` (3,485,791 bytes), a notebook and `main_csv_generation.py`. The CSV has only `timestamp`, `Team1` (home), `Team2` (away), `Conf1` and `Conf2`. It has no scores, rankings, rosters or players.
- Source notes: the data came from the CollegeFootballData API. The README says 2020 is inconsistent because of COVID-19 and warns about 1939-1945 and data before 1970.
- Reused now: `expansion/import-cfb-century.py` checks the archive columns, size and MIT license, then writes the season index, per-year `cfb-century/YYYY.json` files and `LICENSE.txt`. `expansion/cfb-century.js` provides the archive browser and read-only membership helpers. Its `historicalPlan` function builds realignment previews only when every school maps to one native FBS conference. `expansion/cfb-century.test.mjs` and `expansion/test-cfb-century.py` check the importer and helpers. The Pages workflow runs the importer on the zip.
- Adapt if needed: factual dates, home/away pairs and conference observations can support archive screens and safe realignment previews. Keep the MIT notice and source hash with any derived data.
- Keep separate: do not invent scores or rosters from this archive. Do not auto-apply historical membership to saves. Keep the queue through the existing native realignment API. Treat conference observations as 1924-2024 FBS data, not as current alignment. Extinct conferences and ambiguous school names still block in `historicalPlan`.

### RetroBowlNIL: study ideas only; keep it out of the game

- Source: `9437662^:RetroBowlNIL-main.zip`, 7,747,502 bytes, SHA-256 `17dc52db50c3c5c9e7a263c6dea013f14cbafe65373b73eaf83656527cc01d42`.
- The `LICENSE` file is BSD 2-Clause, Copyright (c) 2026 mike9k1. The README describes v0.0.7 as an NIL enhancement mod for Retro Bowl College 26 and tells users to redirect `RetroBowl.js` to `RetroBowlNIL_v0.0.7.js` with a browser extension.
- Contents: `README.md`, `LICENSE`, `Teams_CO.txt` (262 lines; team names, colors, ratings, rivals and academics) and seven JS files, `RetroBowlNIL_v0.0.1.js` through `v0.0.7.js`. Each JS file is about 9.1 MB and holds a full game runtime, not a small add-on. The latest file has 4,106 `gml_` function definitions. Changes are marked with comments such as `// modified function`.
- Changes found between v0.0.1 and v0.0.7: 24 functions differ; 13 have code changes and 11 have only comment changes. The code changes raise roster limits (to 14 in v0.0.7) and recruiting credit limits and boosts (50/60 to 400/600, and 30 to 200). Draft-list generation grows from 50 to 80 generated players. Some generated players get older "transfer portal" ages (+1 to +3 years on 2 of 5 rolls). Older generated players get small attribute boosts, experience levels and salary multipliers up to 2.5x. A bye week gives +5 percent grade and skips the normal grade decrease.
- No NIL-specific money, offer or budget system was found. The name refers to transfer-portal-style player generation and recruiting-credit changes.
- Reuse or adapt: only the ideas, after a new design in our own code. Useful candidates are a capped experience bonus for older transfer players, a capped salary effect for that bonus, and bye-week academic recovery. Put such rules into the existing Recruiting 2.0, player development or coach dashboard state. Do not add a parallel save field or a new UI flow.
- Keep separate: the seven full JS bundles, `Teams_CO.txt`, team colors and ratings, compiled functions, copy and patch offsets. The author's BSD 2-Clause license covers the author's changes at most. It does not show rights to the base Retro Bowl College 26 game code or team data inside the archive. Do not copy or distribute those files. The one-file patch also has no tests or save migration, and v0.0.7 still checks old 50/60 cap values in `s_get_roster_cap` after it changed validation to 400/600.
- Current coverage: Recruiting 2.0 already has NIL budgets, transfer portal era limits, pipeline points and Signing Day history. The existing development and roster modules already own player growth. Add these ideas only if a real gap remains.

### cfbfastR: offline reference and import source, not a runtime library

- Source: `9437662^:cfbfastR-main.zip`, 6,809,544 bytes, SHA-256 `3dc659bc334092e87589e20fbd0effd8cc71b24ea6a521e5f02250adac53f7d4`.
- Package: cfbfastR 3.1.0, an R package. `LICENSE.md` is MIT, Copyright (c) 2021-2026 cfbfastR authors. The package code is MIT. Data fetched from CollegeFootballData, ESPN, Fox Sports, Yahoo Sports or SportsDataVerse, and downloaded model files, can have their own terms. Check those terms and attribution before reusing any fetched data or model.
- Contents: 867 archive entries. The archive has R code, Python helpers, 41 Parquet files, 38 gzip files, 10 CSV files, 8 JSON files and three small `.rda` lookup tables (`cfbd_conf_types_df`, `cfbd_play_type_df`, `min_year_map_df`). It does not contain a full college football data pack. Most data files are parity test fixtures and slices. The loaders fetch data from APIs or SportsDataVerse releases.
- Candidate to adapt: `R/pbp_taxonomy.R` gives one play-type table for kickoffs, turnovers, scores, offense and defense scores, normal plays, penalties, interceptions, punts, field goals and turnover play types. Our play-by-play, box score, special teams and return-review tests can use the same event groups. Port the small pure logic to JS or Python with the MIT notice and new tests.
- Candidate to adapt: `R/helper_pbp_penalty_detection.R` and `helper_pbp_penalty_enforcement.R` describe real multi-foul cases. A play can have two fouls where only one is declined, so `penalty_all_declined` is the safe test that the play stood. They treat `"no play"` and `"nullified by penalty"` as the negation signal, and leave automatic-first-down fouls as `unknown` when the text cannot prove the result. Use these cases to test our penalty engine. Do not replace our live engine with text parsing.
- Candidate to adapt: `R/cfb_fourth_down_decisions.R`, `R/pbp_fourth_down.R` and `R/pbp_decision_state.R` score go-for-it, field-goal and punt choices by win probability. They use a 76-class gain model, era inputs and downloaded xgboost/arrow models. They can guide an original CPU fourth-down lookup table or offline calibration. They need a separate license check for the models and cannot run in the browser.
- Candidate to adapt: `R/load_cfb_groups.R` loads conference and division lineages from SportsDataVerse `cfb_groups`, with stable group IDs across renames and season aliases. `R/cfbd_conferences.R` wraps CollegeFootballData endpoints for conference information, affiliations and changes; treat it as an online reference only. The project already uses the pinned 1998 `cfb_groups` file in `expansion/import-1998-archive.py`; reuse lineage ideas only with a pinned source and checksum. `R/cfbd_players.R` and `R/cfbd_recruiting.R` show useful field layouts for offline imports. `R/load_cfb_usage.R` has special-teams usage loaders for kickers, punters, returners, blocks and teams.
- First candidate: the play taxonomy and penalty test cases. They are small, self-contained and need no external model. Check fourth-down model terms separately.
- Current link in the repo: `expansion/import-historical-exhibition.py` downloads roster CSVs from the pinned `sportsdataverse/cfbfastR-data` commit `46a492118e895fa9bd9540cb6233bf85cdfac41f`. That is the data repository, not this R package. `expansion/expansion-cfb-reference.js` holds static conference and play-type lists with a comment that says they came from cfbfastR documentation. It is built as data only and does not change the engine. Treat its P5/G5 labels as current-era labels, not historical membership. Pin its source version and add the MIT notice when the file is next edited.
- Keep separate: do not add R, xgboost, arrow, API keys, live network calls or unpinned downloads to the game or the Pages build. Do not use it as proof of complete historical coverage. Do not put real player data into fictional or generated pools without a clear label and source.

### Madden ability files: no direct reuse; do not restore

- Source files in `9437662^`: `madden-abilities.js` (10,175 bytes, SHA-256 `7414d368448ba42cef3a46b60edbbfbfb336518d230fc8d6bf09fc3bdd8044cd`), `madden-abilities (1).js` (same hash), `madden-abilities-data.json` (4,491 bytes, SHA-256 `8a86388a09cbaa0d8012eb495e4fe3efd0c88b0e60e3dbf6401c2a03e9fb4eca`) and `madden-abilities-data (1).json` (same hash). No license file or license header was found.
- Contents: a standalone `MaddenAbilitiesEngine` demo with five hard-coded players, the `rbe_madden_abilities_v1` localStorage key, a modal UI, a `mcfb:abilitiesUpdated` browser event, manual "in the zone" toggles and a three-success streak counter. The JSON has three tier labels (`XF` X-Factor, `SS` Superstar and unused `IMPACT` CFB Impact) and 13 abilities: eight X-Factor and five Superstar. Examples include Bazooka, Double Me, RAC 'Em Up and Hot Route Master. Several other names overlap original registry abilities.
- Current owner: `expansion/ability-registry.js` has 101 original abilities in five tiers, and `expansion/expansion-player-abilities.js` owns native-map identity, six Gamebreakers, modifier hooks and match-scoped progress. V0.11.0 removed these duplicate demos on purpose. Do not add their localStorage pool, UI, events or catalog.
- Reuse or adapt: only clean-room design ideas, such as consecutive-play triggers, drive counters, a visible activation timer and clear knockout rules. Add any new idea to the existing registry and player-ability module with distinct effects and tests. Do not copy branded names such as Bazooka, Double Me, RAC 'Em Up or Hot Route Master. Several other names already exist in our original registry.
- Keep separate: all four files. No license permits copying them. Their names and mechanics also borrow from Madden/College Football branding and would conflict with the current systems.

### Guardrails

- Do not restore removed packs. Add adapted code or data only with its source URL, commit or hash, license notice and attribution. If terms are unclear, do not copy.
- Keep factual historical data separate from fictional or generated saves.
- Keep one owner for abilities, recruiting, archive membership, realignment and live penalties. Do not add parallel state or UI.
- No gameplay code or save format changed in this review.
