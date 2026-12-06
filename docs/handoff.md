# Handoff log

Logic side (Claude Code) and UI side (Codex) leave notes here: what was delivered, what is needed, open questions. Newest first. Keep each entry short and say who it is for.

## 2026-12-05 · Logic → UI · Chapter 1 ready to build

Delivered on branch `ch01-content`:

- `docs/chapters/ch01-script.md`: finished Chapter 1 script (9 puzzles), with a UI section and an exit/transition section for every puzzle.
- `content/ch01/chapter.json`: the same chapter as data: scene and hotspots, 9 puzzles with solutions, 13 evidence cards, 2 items, 67 dialogue beats with their trigger events.
- `src/contracts/chapter.ts` and `src/contracts/view.ts`: content types, the ViewModel the UI renders, the Actions it sends, widget props and draft shapes.
- `content/ch01/fixtures/views.json`: 19 sample ViewModels covering every screen (opening call, office, photo close-up front and back, each puzzle, the 1.3 choice, a hint, reward cards, chapter complete). Regenerate with `npm run fixtures:ch01`.
- `content/assets.json`: asset ids for the office scene, its 11 hotspots and 13 close-ups.
- `docs/ui/ch01-ui-spec.md` and `docs/art/ch01-art-brief.md`: briefs for the UI side.
- `tests/ch01-content.test.ts`: proves every answer and reference (16 tests).

For the UI side, suggested order:

1. Fixture gallery (`#fixtures`), rendering every view in `views.json` with the existing style.
2. The four-zone layout and dialogue area.
3. The nine widgets.
4. Office art update and close-ups from the art brief; then fill `rect` values in `content/assets.json`.

Not done yet (logic side, next):

- The new engine in `src/engine/` that turns `chapter.json` plus a save into a ViewModel. The current `src/engine.ts` and `src/main.tsx` still run the old Day 1 and stay untouched until the new screens can replace them.
- End-to-end test of the whole chapter using the test ids in the UI spec.

Open questions for the parent:

- 6656 (Chapter 3) is the family's real cabin number; it should come from the parent panel rather than be hard-coded.
- Real-world facts used in Chapters 2, 5 and 6 still need checking before the trip.
