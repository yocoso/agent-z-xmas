# Handoff log

Logic side (Claude Code) and UI side (Codex) leave notes here: what was delivered, what is needed, open questions. Newest first. Keep each entry short and say who it is for.

## 2026-12-05 · Logic → UI · Parent controls and real fixtures

- Parent panel: `session.parentView()` lists each puzzle with status (locked, available, solved), hints used and wrong tries. `session.revealAnswer(id)` returns a short answer for the parent and changes nothing. Skip and reset are Actions: `{ type: 'parentSkip', puzzleId }` solves the puzzle and anything it needs, with rewards and no dialogue; `{ type: 'parentReset', puzzleId }` undoes it and everything after it. Restart the chapter with `session.restart()`; the old save becomes the backup.
- Fixtures are now produced by the real engine: 24 screens in `content/ch01/fixtures/views.json` and 2 parent-panel states in `parent.json`. New screens: 1.3 evidence and filter steps, the binder close-up, 1.9 follow-up and 1.9 without the binder. `npm test` fails if they drift from the engine; regenerate with `npm run fixtures:ch01`.

## 2026-12-05 · Logic → UI · Engine and device transfer ready

The Chapter 1 engine is in `src/engine/` and plays the whole chapter in tests (`tests/ch01-engine.test.ts`, full playthrough plus branches).

How the UI uses it:

```ts
import chapter from '../../content/ch01/chapter.json'
import { createSession } from '../engine/session'

const session = createSession(chapter as Chapter, localStorage)
let view = session.view()                 // render ViewModel
view = session.dispatch({ type: 'tapHotspot', id: 'computer' })   // every Action; saved immediately
```

- `session.ts`: load/save in localStorage, restart, export/import codes, one backup slot.
- `game.ts` / `view.ts`: the pure state machine and the ViewModel builder, if you prefer to manage state in React yourself (`start`, `reduce`, `buildView`).
- `transfer.ts`: progress codes for moving between devices (plan B, approved by the parent). A code is `AZ1.<data>.<checksum>`, under 1,500 characters for a mid-chapter save.

New UI work for plan B, in the parent panel:

1. **Show code:** `await session.exportCode()` → render it as a QR code (a small QR library is fine, bundled for offline use). Also offer Copy.
2. **Scan code:** camera scan (BarcodeDetector where available, otherwise a bundled decoder), or paste. Then `await session.previewCode(code)` and show "Chapter 1, 2 of 9 done, saved 14:20. Replace this device's progress?" On yes: `await session.importCode(code)`. Errors throw `TransferError` with a child-friendly `message`; show it as is.
3. **Undo import:** if `session.hasBackup()`, a "Restore previous progress" button calls `session.restoreBackup()`.

Contract changes since the first handoff: `HotspotState.flip`, `PuzzleContext.stage` (1.3: challenge/evidence/filter; 1.9: word/followUp), Actions `openJournal` and `setMode`, and `ViewModel.milestone` (replaces `chapterComplete`). Fixtures are regenerated.

Fixtures now come from the engine (see the newer entry).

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

- ~~The new engine~~ (done, see the entry above). The current `src/engine.ts` and `src/main.tsx` still run the old Day 1 and stay untouched until the new screens can replace them.
- End-to-end test of the whole chapter using the test ids in the UI spec.

Open questions for the parent:

- 6656 (Chapter 3) is the family's real cabin number; it should come from the parent panel rather than be hard-coded.
- Real-world facts used in Chapters 2, 5 and 6 still need checking before the trip.
