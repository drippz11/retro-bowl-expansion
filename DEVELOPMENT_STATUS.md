# Development status

Updated: 2026-12-29

## Repository state

- Official repo: https://github.com/drippz11/retro-bowl-expansion
- Official site: https://drippz11.github.io/retro-bowl-expansion/
- Latest live parent release before the audit batch: `24afdba` (release `0.7.2`), verified through `release.json` and live asset checks at the start of the audit.
- The audit batch is a normal pull request from `origin/main`. Verify the live `release.json` commit after deployment before treating it as live.
- Permanent tracker: `DEVELOPMENT_ROADMAP.md`. Use section 15 for the current audit and feature register.
- Support docs: `docs/AUDIT-2026-12-29.md`, `docs/KNOWN-ISSUES.md`, `docs/HISTORICAL-DATA-COVERAGE.md`, `docs/TESTING.md`, `docs/SAVE-COMPATIBILITY.md`, `docs/RELEASE-HISTORY.md`, `docs/ENGINE-LIMITATIONS.md`.
- Workflows: `Build Retro Bowl Expansion` and `Expansion regression tests`. Both passed on the parent release. No credentials are stored in the repository.

## Current verified checks (before audit batch deployment)

- Node suites after the new regression test: 148 tests, 137 pass, 11 skip, 0 fail.
- Historical Moments batch 1 added 5 tests; combined local run now 153 tests, 142 pass, 11 skip, 0 fail. The 11 skipped tests need `RBU_GAME_DIR` from a built site.
- Python suites: 5 importer/data test scripts pass.
- New audit regression: broadcast event feed records a caught pass with no `speechSynthesis` present.
- Static scans: no `eval`, `new Function`, `innerHTML` or inline HTML injection in expansion JavaScript. No secrets found.
- Browser automation: unavailable. No E2E, visual, mobile or Chromebook test completed.
- Manual full-game, franchise, career and historical-rule playthroughs: not done in this audit.

## Deployed feature state

- Native engine: preserved. Upstream commit is pinned and checked in the build workflow.
- All-time engine, historical roster imports, conference presets, historical postseason/overtime adapters, League Rules, NFL Franchise Central, Campus View/City View, Recruiting Central, broadcast event data, broadcast settings, coaching philosophies, Career Settings: code and automated tests exist; live assets were spot-checked with HTTP. Full user flows need browser verification.
- Broadcast event bug fixed in this batch: events now reach the feed without browser speech synthesis. Remaining P2: event feed still relies on narrator audio being enabled.
- Historical coverage remains partial. No season is certified complete. Rosters keep preview labels.
- Missing or unfinished work remains: many broadcast network packages, full gameplay sliders, Film Room, optional player home, Stats Central menu, deep historical rules UI, long-run simulation tests, mobile/Chromebook verification and browser E2E.
- Menu music remains postponed and not started.

## Release rule

Run relevant tests, merge through a pull request, wait for the Pages build, verify `release.json` and live functionality, update notes, then announce deployment. A commit or a green workflow alone is not proof that every feature works.
