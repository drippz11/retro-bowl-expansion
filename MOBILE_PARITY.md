# Mobile parity requirements

One game, one feature set, one release schedule. A mobile or tablet user must get the same football depth as a desktop user. Only controls, layout, resolution and performance settings may adapt.

## Required behavior

- Every gameplay, simulation, presentation, save and customization feature must be available on iPhone Safari and Chrome, Android browsers, iPad/tablets, Chromebooks, Windows, macOS and touchscreen laptops.
- Do not hide a feature at small widths or because a coarse pointer/touchscreen was detected. Use responsive layout, scrolling, a compact mode or an alternate control only.
- Keep landscape as the main gameplay orientation and provide clear portrait behavior/rotation guidance where the engine requires landscape.
- Respect notch/safe-area insets on fixed HUD elements. They must not cover playbook, controls, scorebug, ticker or result graphics.
- Touch targets must be usable on phones (minimum 44×44 CSS pixels where practical). Keyboard and mouse input must keep working on desktop and Chromebooks.
- Audio must initialize from a user interaction on mobile. Practice Mode stays free of crowd noise and broadcast commentary.
- Updates must reach returning and cached sessions without clearing saves or browsing history. Keep script/style URLs cache-busted by content hash and keep the game build stamp visible.
- Prefer DOM/CSS layout, cheap transforms and bounded polling. Avoid duplicate loops, accumulating listeners and new network requests on startup.

## Required every-change checks

For any UI, HUD, broadcast graphic or gameplay change, check at least:

- Desktop: 1366×768 or 1920×1080.
- Phone landscape: 844×390 (iPhone 12/13 class) and 667×375 (iPhone SE class).
- Phone portrait: 390×844 and 320×568 where the screen supports it.
- Tablet/large: 768×1024 and 1024×768.

Check: no overlapping controls, no hidden interface elements, no horizontal overflow, readable text, working touch and keyboard actions, safe-area placement, and no console errors.

## Evidence labels

Keep these separate in reports:

- **Automated unit/source test** — `node --test`, syntax checks, patch assertions.
- **Browser emulation** — desktop/mobile viewport in a browser engine.
- **Physical device** — real iPhone/Android/tablet/Chromebook. Only this counts as physical-device PASS.
- **Unverified** — not run on that platform. Never report it as passing.

## Current known parity gaps

- Physical iPhone Safari/Chrome, Android, tablet and Chromebook testing was not performed for the latest builds. Treat all mobile columns as `⚠️ UNVERIFIED` until a real device check is recorded.
- Automated Playwright/browser parity tests are still a next step; current regression protection is Node tests plus workflow syntax/build checks.
- Coverage of all 14+ broadcast packages, full-season playthroughs, long-session performance and save migration on physical devices remains incomplete.
