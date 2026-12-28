# Football Asset Editor integration reference

Inspected against public release `v0.1.1245`.

## Public files accessed

- Release metadata and release notes for `FootballAssetEditor-0.1.1245.zip`.
- `FootballAssetEditor-PluginSdk-0.1.1245.zip`, including `README.md`, `FootballEditor.PluginSdk.targets`, and the `Template/MyPlugin` sample.
- SDK reference assemblies and XML documentation for editor, plugin, GPU, services, EBX, resources, profiles and I/O APIs.
- Main release archive inventory, including built-in plugin folders for animations, behavior trees, fields, franchise, game sounds, presentation, stadiums, uniforms and soundtrack.

The main archive was inventoried but not extracted or redistributed. No proprietary game assets or editor binaries were copied into this repository.

## Real SDK capabilities

The SDK exposes an editor/plugin API with tools, asset tabs, EBX readers, mod projects, busy/progress scopes, texture, mesh, audio and video access, and mod file converters/exporters. Plugins run in the editor and can add tools and views; they cannot usefully replace or directly control the browser engine in this repository.

Public plugin folders show relevant editor-side areas:

- audio and soundtrack
- animations
- fields and stadiums
- uniforms
- presentation
- franchise and behavior trees
- mod conversion and game modifiers

## Realistic Retro Bowl Expansion integration

The best near-term integrations are browser-friendly asset packs:

- convert authorized stadium, field and uniform art to PNG/WebP and JSON manifests
- convert authorized audio to short OGG/MP3 reaction clips and provide safe HTML audio fallbacks
- convert approved texture/helmet/face data into browser manifests without proprietary source extraction
- import playbook, formation and dynasty JSON with strict schema validation and origin/license fields
- build an offline asset-pipeline plugin or script that validates dimensions, formats and authorization

Direct SDK DLL loading, EA/Frostbite runtime patching or redistribution of game assets are not compatible with this browser build. Any asset pack must retain an explicit license and must not claim that the public SDK ships licensed roster, stadium or broadcast assets.

## Implemented browser pack system

The expansion now includes a validated JSON asset-pack importer in the broadcast settings dialog. It:

- requires a supported pack version and authorization declaration;
- accepts only signed-down browser-relative asset paths under `assets/packs/`;
- supports audio, stadium, uniform, playbook, appearance, dynasty, broadcast and commentary categories;
- stores packs in local browser storage;
- supports activation, removal and duplicate-id replacement;
- rejects unknown asset kinds, unsafe paths, duplicate paths and missing authorization.

No proprietary Asset Editor assets are included or automatically distributed.
