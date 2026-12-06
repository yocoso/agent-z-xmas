# Chapter 1 UI spec (for the UI side)

This is the brief for building Chapter 1's screens. The story, puzzle logic and every line of dialogue are owned by the logic side and already exist as data. Your job is to show them and send the player's actions back.

Read first:

- `docs/chapters/ch01-script.md`: the finished script. Each puzzle has a 界面 (UI) section with the detailed controls, and a 完成、退出与衔接 section with how the screen ends and what comes next.
- `src/contracts/view.ts`: what you render (`ViewModel`) and what you send back (`Action`). Do not change it; ask in `docs/handoff.md`.
- `content/ch01/fixtures/views.json`: 19 sample ViewModels, one for every Chapter 1 screen. Build against these before the engine is ready.
- `content/assets.json`: asset ids. You own the files and the hotspot rects.

## Ground rules

1. **Keep the existing visual style.** Use the tokens and components that are already in the project: the colours and type in `src/style.css` (`--ink`, `--dim`, `--mint`, `--amber`, `--border`, `--surface`), buttons and `.primary`, `.masthead`, `.illustrated-room` and `.hotspot`, the incoming call screen (`CallAnswer`), the `Listen` button (`src/audio.tsx`), the PIN tools (`TerminalTools`), the route schematic (`Scout` in `PuzzleView.tsx`) and the cipher table (`Manual`). Do not restyle existing screens. New widgets should look like they were always there.
2. **The UI never decides story or answers.** It does not check answers, choose lines, or unlock anything. It renders the ViewModel and sends Actions.
3. **All player-facing text comes from data.** Do not write new dialogue or puzzle text. Labels on controls (Check, Back, Verify) are fine.
4. **Text the player must read exactly is HTML, not baked into images.** Numbers, names, dates, the 5×5 table, the beep table, note pieces. Images carry the mood; HTML carries the facts.
5. **Mobile first.** It must work on an iPhone in portrait, at 360 px wide and up. Tap targets at least 44 px. No timers on screen, no fast animation.

## Main layout

One layout for the whole game, four zones from top to bottom:

| Zone | What it shows |
|---|---|
| ① Top bar | Back, chapter and place, journal (with new count), items, listen/look toggle, pause. Reuse `.masthead`. |
| ② Dialogue area | Always at the top. One line at a time: speaker colour, name, text; the line is spoken. |
| ③ Main area | The scene art with hotspots, or the open puzzle, or a close-up card. Puzzles replace the scene; there is no separate pop-up panel. |
| ④ Bottom bar | Hint, plus the puzzle's main button (`view.puzzle.submit.label`, e.g. Send scout, Tune in). |

On a tablet in landscape the dialogue area moves to a left column about one third wide. Same rules.

### Dialogue area rules

- One line at a time (`view.dialogue.current`). Speaker colours: HQ blue, NOVA green, NAVIGATOR purple, ORION orange, COMPASS and RADIO grey, Z amber.
- ◀ sends `dialogueBack`, ▶ sends `dialogueForward`, "Replay" sends `dialogueReplay`. Show `index / total`.
- When the spoken line finishes, wait 1.5 s, then send `dialogueEnded` with the line id; the engine moves to the next line. Do not send it while `browsing` is true (the player went back).
- Choices (`view.dialogue.choices`) appear as buttons along the bottom edge of the dialogue area. Send `choose` with the option id.
- No Hint button (parent request). Hints stay in the content and the engine still supports the `hint` action, but the UI does not offer it. If a hint line ever arrives (`hintLevel` 1–3), show a small "Hint 1/2/3" tag before the text.
- The area can collapse to a one-line strip for large puzzles (1.4 route map); it expands automatically when a new line arrives.
- `fullScreen: true` (opening call): the dialogue fills the screen, using the existing incoming-call look.
- Screens own their lines. Entering a hotspot, close-up or puzzle, or going back to the room, drops the unplayed lines of the screen left behind, and the new screen's lines play again on every visit. Show `dialogue.current` as it is; no UI-side filtering is needed.
- Feedback and trigger lines (a wrong answer, a mark that NOVA notices) become the current line immediately.
- `view.review` (tap a finished object, e.g. the unlocked computer): show a "Solved" card with one entry per puzzle (`title`, `recap`) and a Close button that sends `back`. NOVA says the recap line and then the next step.
- Speech and puzzle sound effects never overlap: when the player plays a beep (1.8) or a station (1.7), pause speech and resume after.

## Events the UI must send

Most story reactions are worked out by the engine from Actions and drafts. The UI only sends these extra events with `{ type: 'event', name }`:

| Event | When |
|---|---|
| `puzzle.idle:1.2:30` | 1.2 has been open 30 s with no marks. |
| `puzzle.idle:1.3:30` | 1.3 has been open 30 s, or the player taps a folder before NOVA's guess. If the player is in the middle of an action, wait until it ends. The engine plays it once per visit. |
| `p.1.3.verify` | Player presses Verify in 1.3. |

Everything else (taps, flips, drafts, submits, choices) goes through the other Action types. The engine raises story events such as `hotspot.tap:computer` or `puzzle.fail:1.5` itself.

## Test ids

Add `data-testid` so end-to-end tests can play the chapter:

- `hotspot-<id>` (e.g. `hotspot-computer`), `closeup-flip`, `closeup-close`
- `dialogue-back`, `dialogue-forward`, `dialogue-replay`, `choice-<optionId>`
- `hint`, `submit`, `back`, `rewards-ok`
- inside widgets: `sort-item-<id>`, `sort-bucket-<id>`, `pin-key-<digit>`, `folder-<id>`, `evidence-slot-<n>`, `evidence-card-<id>`, `verify`, `route-node-<id>`, `route-undo`, `piece-<id>`, `slot-<n>`, `dial-<n>-up`, `dial-<n>-down`, `tuner-minus`, `tuner-plus`, `tuner-listen`, `beep-play-<n>`, `table-row-<value>`, `grid-cell-<row>-<col>`, `museum-<id>`

## Widgets

One widget per puzzle type, all receiving `PuzzleWidgetProps` from `src/contracts/view.ts`. Draft shapes are in `Drafts`. Detailed behaviour for each is in the script's 界面 section.

| Puzzle | Type | Widget notes | Reuse |
|---|---|---|---|
| 1.1 Office Search | `sort` | 6 sentence cards, two buckets (Record, Guess). Drag, or tap card then bucket. Check enabled when all are placed. | — |
| 1.2 Computer Access | `pin-deduction` | Attempt log with exact/misplaced counts as numbers, a notepad of digit marks (unknown/out/in) that also tints the log, keypad. | `TerminalTools`, `.keypad`, `.attempts` |
| 1.3 Project Investigation | `evidence-filter` | 6 folder cards. After the challenge choice, two evidence slots and a Verify button appear above the folders; tapping a slot opens the journal drawer (`context.evidence`). No right/wrong feedback while loading. Folders are tappable only after Verify passes; tap to grey out, tap again to restore, then Open folder. | `.case-board` styles |
| 1.4 The Backup Run | `graph-route` | Route map with energy bar (18, red below 2) and the three required stops ticked off. Undo, Reset, Send scout. | `Scout`, `.schematic`, `.route-status` |
| 1.5 Rebuild the Note | `sequence` | One list of 5 piece cards in the draft's order (starts shuffled); drag up/down to reorder; each has a speaker icon. No colour or link feedback while arranging. | — |
| 1.6 The Locked Safe | `dial-lock` | 4 dials (0–9, up/down or swipe). The note text above the dials. No reference cards. | — |
| 1.7 Radio Frequency | `tuner` | Log list, manual card, slider 88.0–108.0 with −0.1/+0.1, big frequency readout, Listen, Tune in. | — |
| 1.8 Signal Reconstruction | `lookup-fill` | 9 slots (3×3 on phones), each with a play button; the 13-row beep table, each row playable; tap a row to fill the current slot. Patterns are strings of `S` (short) and `L` (long); draw them as ▪ and ▬. | — |
| 1.9 Radio Decryption | `grid-cipher` | 9 letter slots under the carried numbers (`context.carried`); the 5×5 table below; tap a cell to fill. If `context.items` lacks `binder`, show the numbers but disable the table. Then three museum cards. | `Manual` |

Close-ups (`view.closeup`): a large card with the asset, title, Flip (when `canFlip`) and Close. Reward cards (`view.rewardCards`): shown once after a solve, dismissed with `acknowledgeRewards`.

Chapter end (`view.milestone`): a milestone card in the main area, in the style of the existing completed-case screen: the title ("Mission 1 complete"), the key evidence cards found today, and the next mission in a highlighted box ("Visit Endeavour at the California Science Center and find out which flight holds the original design."), then a Back to mission list button (`data-testid="milestone-continue"`).

## Fixture gallery

Please add a development-only gallery (for example at `#fixtures`) that renders every entry in `content/ch01/fixtures/views.json` with a dummy dispatcher. It lets both sides review each screen without playing through. Keep it out of the production build or behind a flag.

## Done when

- Every fixture renders correctly at 360 px and 768 px wide, in the existing style.
- Every control has its test id.
- No component imports answer data (`solution`) or decides what is correct.
