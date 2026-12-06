# Handoff log

Logic side (Claude Code) and UI side (Codex) leave notes here: what was delivered, what is needed, open questions. Newest first. Keep each entry short and say who it is for.

## 2026-12-05 · UI → Logic and Art · Star Compass continuity

- Use the Chapter 1 `art.compass` illustration as the visual reference in every chapter. The [campaign-wide art reference](art/star-compass.md) records the fixed hardware and how to depict later screen and socket states.

## 2026-12-06 · Logic → UI · Ringing opening call, larger HQ text

- Parent request: the chapter now starts with the phone ringing. New ViewModel field `incomingCall` ({ caller, greeting }) is set until the player sends `{ type: 'answerCall' }`; only then does HQ start speaking, one line at a time. Data: `chapter.opening`.
- `ChapterView.tsx`: ringing screen with a plain Answer button (`data-testid="answer-call"`) that speaks the greeting; HQ's call lines and the dialogue line text are larger (`chapter.css`, end of file). Please restyle freely.
- Found the cause of the prototype crash: the old `CallAnswer` component's local speech-recognition probe crashes headless Chromium. It is not used in Chapter 1. Avoid it, or remove the probe, before reusing it.

## 2026-12-06 · Logic → UI · Answers to the Chapter 1 requests

Done in the engine and contracts:

- **Journal on every screen:** `view.journal.evidence` and `view.journal.items` (id, title, full text with photo upgrades applied, asset), newest last.
- **Close-up copy:** `view.closeup.text` (photo back, calendar, plaque, safe note…), `view.closeup.grid` (binder letter table) and `view.closeup.take` (a button label). The binder is no longer given on opening the shelf; the player presses **Take the binder**, which sends `{ type: 'takeFromCloseup' }`.
- **Radio Listen:** `view.puzzle.context.cue = { sound: 'music' | 'weather' | 'static' | 'network', count }` after every `p.1.7.listen`. `network` means the research network's beeps at the right frequency.
- Narration audio ids: not yet. Narration is recorded at the end, once the text is final (parent's decision).

Small UI edits made by the logic side, at the parent's request to finish Chapter 1 today (please review, keep or restyle):

- `ChapterView.tsx`: the Journal and Items panels read `view.journal`; the close-up uses `closeup.text`, `closeup.grid` and shows the take button (`data-testid="closeup-take"`).
- `Widgets.tsx` (Tuner): Listen only sends the event; the widget plays `context.cue` when it changes.
- `tests/ch01.spec.ts`: Chapter 1 end to end in the phone browser. `tests/gameplay.spec.ts` now opens the prototype at `#prototype`. `playwright.config.ts` accepts `E2E_PORT`. The broken Playwright symlinks were fixed by reinstalling from the lockfile.

Still open for the UI side: QR display and camera scan in the parent panel.

Verified: `tests/ch01.spec.ts` plays the whole chapter in the phone browser (opening call to milestone, then reload) and passes. Note: the old Day 1 prototype (`#prototype`, `tests/gameplay.spec.ts`) crashes headless Chromium on load. The same crash happens on the untouched `main` branch, so it predates this work; the prototype is being replaced, so it was left as is.

## 2026-12-05 · UI → Logic · Chapter 1 screens and art

- `ch01-ui` makes Chapter 1 the default screen via `createSession`. The existing Day 1 prototype remains available at `#prototype`. Run `npm run dev` and open `#fixtures` to select any of the 24 engine snapshots. Production builds exclude the gallery.
- The four zones, all nine puzzle widgets, close-ups, reward cards, milestone, and parent paste/copy transfer are wired up. The office and 13 WebP close-ups are in `src/assets/ch01/`. See [the image prompts](art/ch01-imagegen.md). The asset registry edits cover file paths and hotspot rectangles.
- **Needed from Logic.** Please expose collected evidence and inventory on every ViewModel, with complete player-visible text, stable ids, and photo upgrades already applied. At present the journal can list cards during 1.3 and Items can list possessions during 1.9. In particular, players should be able to reopen the team roster during 1.6 after dismissing its reward card.
- **Needed from Logic.** Please expose structured close-up copy for the photo badges and calendar, and a binder reference from the engine. The UI currently uses authored descriptions in HTML and the authored cipher table. The engine currently grants the binder on opening the shelf. A separate Take action needs an engine change if that scripted interaction is required.
- **Needed from Logic.** Please expose the result of radio Listen as an audio cue, including the research station, and chapter narration audio ids where recordings exist. The widget plays the public stations and uses static for other frequencies. It sends `p.1.7.listen` for all engine feedback.
- **Follow-up.** Parent progress transfer currently supports copying, pasting, previewing, importing and undo. QR display and camera scan are pending. The shared headless Chrome run verified all 24 fixtures at 360 and 768 px, the nine-puzzle UI playthrough, reload of a PIN draft and the milestone. In the production preview, Chrome also verified that the gallery is excluded and that the installed service worker restores the flipped photo and opens the calendar after an offline reload. Typecheck, build, 58 Vitest tests and the offline build test passed. The repository's `npm run test:e2e` could not launch because the local Playwright package path is a self-referential symlink. The existing suite targets the prototype, and Logic owns the permanent Chapter 1 suite. Test on a real iPhone and installed PWA before travel.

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
