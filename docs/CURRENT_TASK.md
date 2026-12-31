# CURRENT_TASK.md

Last updated: 2026-12-31
Branch: main
Release: 0.15.0 (integration inventory: `docs/INTEGRATION-INVENTORY-2026-12-31.md`)

## Current task

V0.15.0 integration batch: merged newer `origin/main` work, kept the local X-Factor overlay, longer quarters, QWERTY names and live penalty follow-through, and added speech-only name normalization in commentary.

## Verified in this batch

- No new uploaded commentary audio, images or game packs were found in the workspace or on `origin/main`.
- `origin/main` (six commits through `a47bb96`) merged into local `main` without conflicts.
- Focused tests pass, including the new pronunciation regression test.
- Generated `expansion/__pycache__/` removed.

## Next priorities

1. Native browser checklist for live X-Factor cards, penalties, Historic Moments and commentary timing.
2. Obtain verified roster `Tone` sources for the 268 named players on 14 college teams that still have a blank tone. Do not infer tones from names.
3. Browser and mobile tests for QWERTY name entry, longer quarters and broadcast packages.
4. Complete verified historical season data and missing network presentation packages.
5. Inspect Vitrilx `.rbcpack` only if its format and license become clear.

## Notes

- Historic Moments already inject teams, rosters, score, quarter, clock, down, distance, field position, possession, timeouts and phase. Do not treat this as blocked.
- `docs/KNOWN-ISSUES.md` and `docs/INTEGRATION-INVENTORY-2026-12-31.md` are the current gap references.
- Tests that need a built game directory still skip without `RBU_GAME_DIR`.
