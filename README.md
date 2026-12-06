# Agent Z · The Voyager Conspiracy

A private offline-first investigation for the family’s December 19–28, 2026 trip. The playable Day 1 case follows the HQ briefing through Orion’s office, the laboratory, the virtual scout base and a final evidence review. Days 2–10 are planned.

## Local testing

Use Node.js 22.12 or newer.

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite. The browser’s local English voice can read the briefing and clues. All narration also appears as text or structured puzzle data.

```sh
npm run typecheck
npm test
npm run build
npm run test:offline
npx playwright install chromium
npm run test:e2e
```

Run `npm run preview` and open its localhost URL for manual offline testing. Stop any separate preview instance before running Playwright, which starts its own production preview on port 4173. Confirm **Ready offline**, use the browser’s offline controls, reload, and continue from a saved draft. Desktop emulation complements the real iPhone check.

## Narration and iPhone testing

On a Mac with the Samantha voice installed, run `node scripts/narration.mjs` to generate bundled narration, then build again. Listen to the generated recordings before publishing. The briefing, objects, prompts, hint levels, journal entries, route costs, cipher manual, and signal have replay controls.

When authorized to publish, upload the contents of `dist/` to a private HTTPS static host. Serve `sw.js` with revalidation so updates can install. The app supports hosting under a path. To test on iPhone, open the HTTPS site in Safari, use Share → Add to Home Screen, and launch the installed copy while online. Check **Ready offline** in the app you will travel with. Enable airplane mode and check that the briefing, media, office, puzzles, journal, save/resume, and JSON backup all work. Repeat in Safari if you plan to play there. Export progress from Parent controls before travel since browser storage can be evicted.

The Parent panel can skip an available puzzle, reset it and its dependents, or restart the whole case. A skip grants the linked reward so a parent can keep the investigation moving. The supplied family itinerary is a story scaffold and the in-game itinerary marks Days 2–10 as planned.

[Game design](docs/GAME_DESIGN.md) · [Campaign direction and spoilers](docs/CAMPAIGN_DIRECTION.md) · [Implementation status](docs/IMPLEMENTATION.md)
