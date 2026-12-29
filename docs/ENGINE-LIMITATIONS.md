# Engine limitations

Updated: 2026-12-29

Retro Bowl Expansion is a mod of the GameMaker HTML5 game from upstream `jaxsonbunch/retro-bowl-modded`. The game ships as compiled JavaScript plus upstream mod hooks. The project must not rebuild the engine.

## Confirmed limits

- **Compiled gameplay:** gameplay functions are generated GameMaker scripts. Changes must use named hooks, modifiers, tuning knobs or data adapters. Deep rewrites of physics or animation are not safe.
- **Pinned upstream revision:** the build pins `8ebdbef6a03ec1cfa385483e28391208429b2c66`. Updating upstream needs a full regression pass because anchors and hooks can change.
- **Playable positions:** native gameplay supports the positions already present in the upstream QB/career engine. New positions cannot be advertised as fully playable unless real engine duties exist.
- **Speech:** spoken calls use browser speech synthesis with natural male voices, or registered local audio clips. Browsers with no suitable voice cannot speak. Autoplay rules can block audio until a user gesture.
- **No menu music:** postponed by project decision.
- **Voice and audio rights:** no cloned real commentators and no unauthorized recordings. Only original, public-domain or properly licensed audio may be added.
- **No backend:** the site is static GitHub Pages. There is no server save, account system or secure secret store in the client.
- **Static data:** large historical rosters are generated at build time and loaded by the game. Extra lazy loading needs care because the game uses script tags and browser caches.
- **Native Career Mode scope:** much of the requested career experience already exists upstream. Expansion code should observe and tune it instead of duplicating screens.
- **Historical data:** many seasons and schools lack a complete official roster or verified rules source. Missing data cannot be invented. Preview labels must remain.
- **Browser storage:** device preferences use `localStorage`; native saves use IndexedDB and INI text. Storage limits and private browsing behavior vary by browser.
- **No headless full game test in this environment:** Node tests cover pure modules and text wiring. Real gameplay needs a browser or a built runtime.
- **Cloud browser unavailable during audit:** visual, touch, E2E, mobile and Chromebook checks remain open.

## Safe extension patterns

1. Pure data and rule modules with Node tests.
2. Small native patches with exact anchor checks and syntax checks.
3. Optional menus built in the existing pixel style.
4. Device settings under versioned keys.
5. Runtime hooks that read real engine state and use neutral text when the engine cannot identify a player.
6. Clear labels for generated, partial, preview or fictional content.
