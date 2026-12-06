# Implementation and progress

## Architecture

- `content/day1-slice.json` owns dialogue, objects, rules, rewards and hints. `day1-evidence.json` carries the witness statements and ordering warning from the design. `campaign.json` provides the visible itinerary names without future plot spoilers.
- `src/engine.ts` defines puzzle schemas, shared availability, deterministic answer validation, progression and save import validation. Reward ownership and journal evidence derive from the same save as prerequisites. Resetting a prerequisite removes dependent puzzle progress and rewards.
- React renders three connected rooms with labeled investigation controls and eight contextual puzzles. Native dialog controls expose the journal, inventory, itinerary, and adult controls. Save data contains scene, paused scene, inspected objects, drafts, hint levels, and results. Local storage and JSON backup both use a versioned record.
- Browser narration uses an installed on-device English voice and provides visible text. The app can play bundled WAV clips produced by `scripts/narration.mjs`, with device narration as fallback. The production service worker precaches every file in the build and supports range requests for cached audio.
- The installed app requires an initial successful production precache. The offline indicator checks each required URL, and the parent panel can retry. Local storage and the offline cache can be evicted separately.

## Status

| Deliverable | Status |
| --- | --- |
| Day 1 briefing, office, lab, scout base, eight puzzles, journal and final debrief | Implemented |
| Progressive hints, autosave and resume, backup import/export, parent skip and cascading reset | Implemented |
| Static build, offline cache verification and installable app manifest | Implemented, physical device verification pending |
| Bundled audio | Generation attempted in the workspace. macOS speech returned empty files in the sandbox. Device speech and transcripts are implemented. Generate and test bundled clips before the device playtest. |
| Automated validation | Typecheck, production build, thirteen Vitest checks, and the worker’s offline build test pass. Seven Playwright flows are authored. The sandbox refused the local preview server port, so browser tests could not start. |
| Difficulty and audio usability | Target-player playtest pending |
| Days 2–10 | Campaign architecture documented, gameplay planned |

## Next development gate

Run the Day 1 prototype on the family device. Verify narration and comfort while stationary, record solve times and hint use, and test the production PWA in airplane mode. Use the results to calibrate chapter expansion in the order laid out in [Campaign direction](CAMPAIGN_DIRECTION.md).

## Modern office artwork

The office uses `src/office-modern.webp`, generated with the built-in ImageGen tool. All nine investigation controls are anchored to the matching objects in the image.

> Landscape 3:2 realistic contemporary environmental illustration, 2020s coastal research scientist’s office for a premium detective game. Crisp modern interior, matte navy and pale ash wood, charcoal workstation, large flush-mounted displays, uncluttered architecture, blue evening window light plus soft warm architect task lighting. Nine clearly separated investigation props arranged for clickable overlays: left upper quarter a built-in bookshelf of contemporary flight folders and discreet brushed brass bookend; bottom left a modern widescreen desktop terminal on a compact side desk; upper middle a separate modern large live research-base map display; upper right-middle a matching display or framed paper coastline chart with exactly three pins ordered mountain, hourglass, leaf; far right a closed modern glass laboratory door with keypad. Across the lower central desk arrange, separated with breathing room from left to right, a standing picture frame showing Orion holding a modern metal scientific instrument with three empty sockets, a handheld digital field audio recorder in a low charging cradle, a small modern desk phone with a red voicemail indicator, and a flat rugged communications tablet with a muted amber status light. Use coherent perspective, wide eye-level shot, shallow enough room that every prop reads on a phone. Premium current-day design, no retro computers, cassette decks, antiques, decorative clutter, UI overlays or watermark. Preserve the forensic calm and investigatory tone.

## Laboratory artwork

The laboratory uses `src/laboratory.webp`, generated with the built-in ImageGen tool. Six investigation controls sit over the matching objects. Restoring lab power lifts the dim overlay.

> Landscape 3:2 cinematic realistic environmental illustration for a 2020s point-and-click detective game. Dr. Orion’s empty coastal research laboratory, same modern palette as a premium contemporary research office: matte navy, brushed aluminum, pale oak, cool teal evening and subdued warm emergency task lamps. Wide straight-on view, readable shapes across six separated areas for interactive game hotspots. Far left upper wall: a square electrical patch panel with a clearly visible 4x3 matrix of wire tiles. Upper center: a wide softly lit translucent whiteboard with indistinct scientific sketches, sparse three-color signal traces, no legible writing. Upper right wall: a modern cork evidence board with blank index cards, pins and clips. In the foreground across a continuous workbench, left third: a large taped technical blueprint of a modern handheld brass scientific instrument with three sockets; center: an open charcoal velvet case with three empty hollows shaped like a mountain, an hourglass and a leaf; right third: a black contemporary computer monitor showing subdued teal remote rover camera diagnostics. All six props distinct with good breathing room, no occlusion, moody but bright enough for a child to find objects on a phone. No people, no UI overlay, no instructional text, no watermark.

The current laboratory uses `src/laboratory-daylight.webp`, edited with the built-in ImageGen tool. Its six hotspots remain anchored to the same objects. Daylight stays visible while the low-voltage equipment is offline.

> Edit target: redraw this exact 3:2 camera framing and six prop positions as a bright, ordinary contemporary coastal research lab during daytime. Soft neutral daylight from the left and white ceiling illumination, off-white walls, clean modern pale grey cabinetry, light natural oak countertop, subtle blue and teal accents, crisp natural colors and open shadows. The room should look like a normal, well-maintained 2020s university laboratory. At about the same positions keep wall patch panel far left, large whiteboard centered, corkboard far right, blueprint on left foreground, open black fitted case with mountain, hourglass and leaf cutouts in center foreground, and modern rover monitor at right foreground. Keep the three-socket instrument on the blueprint. Minimal functional details, clean materials, no grunge or retro-industrial treatment, no dramatic teal glow, no dark corners, no people, no overlay text. All objects fully legible and well lit on a mobile screen.

Parent settings can show a reference solution for each puzzle after a PIN check. Revealing a solution is temporary UI state and does not mark the puzzle solved. The PIN is a local convenience gate for an offline game.
