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
