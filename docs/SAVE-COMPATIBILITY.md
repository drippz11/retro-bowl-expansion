# Save compatibility

Updated: 2026-12-29

## Native saves

The upstream engine owns franchise, dynasty, career and exhibition saves. Expansion modules must not replace native save routines or edit native save data on load.

- Native save storage and import/export are implemented by upstream files such as `RBC27Saves` and `RBC27Career`.
- The expansion `career-settings.js` changes career tuning only through `RBC27Tuning`. It does not write career save fields.
- `playbook-system.js` writes a device setting, not a franchise save.
- `broadcast-presentation.js` and `stat-commentary.js` observe game state and add graphics. They do not change saved rosters or schedules.
- `patch-coach-tools.mjs` and `patch-historical-*.mjs` modify native behavior at runtime. Their save effects were not fully re-tested in a browser in this audit.

## Expansion device settings

These keys are local to the browser profile and are safe to clear without deleting a franchise:

| Key | Module | Purpose |
| --- | --- | --- |
| `rbu-broadcast-settings-v1` | `broadcast-settings.js` | Broadcast package, presentation, analyst, crowd and volume |
| `rbu-playbooks-v1` | `playbook-system.js` | CPU offense and defense philosophies |
| `rbu-career-settings-v1` | `career-settings.js` | Career presets and tuning sliders |
| `rbu-stadium-atmosphere-v1` | `stadium-atmosphere.js` | Stadium Pulse and crowd settings |
| `rbu-asset-packs-v1` | `asset-packs.js` | Authorized asset pack state |
| `rbu-world-view-v1` | `world-view.js` | Campus View and City View settings and layouts |
| `rbu-franchise-prefs-v1` | `nfl-franchise.js` | Franchise Central view preferences |

## Compatibility rules for future work

1. Do not erase or rewrite a native save because an expansion field is missing.
2. Add new expansion data under a new versioned key or an additive save field.
3. Validate imported JSON before applying it. Reject arrays where objects are expected and reject malformed JSON. `career-settings.js` and `world-view.js` already do this.
4. Keep device-only preferences out of native saves.
5. Keep backup copies before any destructive migration.
6. Show a readable error when a save cannot load.
7. Test new saves, existing saves, reload, import, export and interrupted save cases in a real browser.

## Open risks

- No browser save migration test was run in this audit.
- Native save import/export security was not re-audited in depth.
- If a future patch changes native save structure, it needs a fixture and migration test before release.
