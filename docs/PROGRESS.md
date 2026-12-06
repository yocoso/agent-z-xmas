# Build progress

## Implemented

- Day 1 office slice with briefing, interactive office, terminal, scout route, radio, reward journal, inventory and debrief.
- Saved PIN deduction board, keypad, named and harder Scout map, bookshelf discovery, agent notes, audio summary, completed-case review and narration speed selection.
- Versioned save and backups, parent skip/reset, install manifest and offline build cache.
- Verified Compass and cargo optimization fixtures for later authoring.

## Remaining for launch

- Playable Days 2–10, daily release controls and the campaign finale.
- Bundled narration on a host that can render valid voice files. Evidence summaries currently use device speech.
- Independent fresh-solver playtest and actual solve timings.
- Browser E2E execution and iPhone Safari plus installed-PWA airplane-mode acceptance. Preview attempts in the sandbox failed to bind locally.

See the [game design](GAME_DESIGN.md), [validation record](PUZZLE_VALIDATION.md) and [implementation record](IMPLEMENTATION.md).

## Day 1 expansion

The office, laboratory and virtual research base are implemented, with eight core puzzles and an evidence-board finale. The lab branches may be investigated in either order. This is a playable first-day story arc, with the 90–120 minute target still subject to family playtesting. Days 2–10 remain planned.

## Chapter 1 rewrite (2026-12-05)

Chapter 1 has been rescripted from the parent's outline (`docs/STORY_OUTLINE.md`) as nine puzzles: `docs/chapters/ch01-script.md`, with data in `content/ch01/chapter.json` and proofs in `tests/ch01-content.test.ts`. Work is split between a logic side and a UI side; see `AGENTS.md` and `docs/handoff.md`. The playable build still runs the older Day 1 until the new engine and screens replace it.

## Chapter 2 playable (2026-12-07)

- Chapter 2 (The Endeavour Archive) plays end to end: HQ's call, the Endeavour hall with two clues (the timeline gives the year, the badge wall gives the number), 2.1 flight number, 2.2 changed rules with a Before / After step and a guess, and 2.3 master key (test rule cards on rows, NOVA fills the table, two hand checks, hold to sign, turn the Compass ring). The chapter-end page follows.
- The campaign now holds several chapters: a save per chapter, the mission timeline reads every chapter's progress, and the debug Jump to menu lists every built chapter.
- Waiting for Codex: the hall illustration, the close-up art and the final hotspot positions (placeholders until then).
- The badge years must be checked against NASA's official mission list before the trip.

## Chapter 1 playable (2026-12-06)

The new Chapter 1 is the default screen: engine (`src/engine/`), UI and art (`src/ui/`, `src/assets/ch01/`). `npm test` (59 tests) proves the content, engine, parent controls, transfer and fixtures; `tests/ch01.spec.ts` plays the chapter end to end in a phone-sized browser. Still to do before the trip: QR display and scan for moving progress, narration audio once the text is final, and testing on a real iPhone and installed PWA in airplane mode. The old Day 1 prototype remains at `#prototype` and crashes headless Chromium (pre-existing).
