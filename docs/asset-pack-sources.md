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

- User-added `century-of-college-football-main.zip`: JacobH140 / Century of College Football Dataset, MIT; factual matchup fields derived from CollegeFootballData. Build preserves the archive license alongside the derived seasonal files. No game scores or player records are present.
- `expansion/data/college-moment-rosters.json`: factual season roster fields extracted from official school athletics rosters/record books for Texas, USC, Notre Dame, Boise State, Oklahoma, Michigan, Appalachian State, Alabama, Auburn, and Georgia. Every entry retains its specific source URL. Only factual names, positions, class, and numbers are included; no photos, artwork, copied biographies, or third-party game assets. Gameplay lineup selection and ratings are original estimates.
