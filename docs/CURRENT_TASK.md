# CURRENT_TASK.md

Last updated: 2027-01-01
Branch: main
Release: 0.18.1

## Current task

V0.18.1 mobile announcement fix: the old oversized native result banners were returning when Simple scorebug mode left `RBCScorebug.inspect().game` null and when Low Lag / scoring graphics off disabled the broadcast presentation. The replacement now falls back to the real native controller, stays visible in the polling tick, and keeps native banners hidden in every result path. Permanent governance files were added: `AGENTS.md`, `FEATURE_MATRIX.md`, `MOBILE_PARITY.md`, `TESTING.md`, `BUG_BACKLOG.md`.

## Previous release context

V0.15.0 integration inventory remains at `docs/INTEGRATION-INVENTORY-2026-12-31.md`.

## Verified in this batch

- Node tests for Simple scorebug fallback, graphics-off suppression and Low Lag compact output: 3/3 pass.
- Updated broadcast and community-fixes suites pass with the new behavior.
- Production deploy and live browser verification of 0.18.1 passed for build 2406B180 (390×844 and 844×390, synthetic Simple-scorebug controller; no console errors). A full played touchdown drive and physical-device checks are still pending.

## Next priorities

1. Verify the live 0.18.1 build in desktop and mobile-emulated browsers, then record physical-device status.
2. Add automated browser/device smoke coverage for viewports, touch, save/load and core gameplay events.
3. Continue the native browser checklist for X-Factor cards, penalties, Historic Moments and commentary timing.
4. Complete verified historical season data and missing network presentation packages.

## Notes

- Historic Moments already inject teams, rosters, score, quarter, clock, down, distance, field position, possession, timeouts and phase. Do not treat this as blocked.
- `docs/KNOWN-ISSUES.md` and `docs/INTEGRATION-INVENTORY-2026-12-31.md` are the current gap references.
- Tests that need a built game directory still skip without `RBU_GAME_DIR`.
