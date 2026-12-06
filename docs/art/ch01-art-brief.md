# Chapter 1 art brief (for the UI side)

Chapter 1 takes place in one room, Dr. Orion's office, plus a set of close-up cards. Asset ids are fixed in `content/assets.json`; you choose file names and fill in paths and hotspot rects there.

## Style

Match the current office art (`src/office-modern.webp`) and its prompt in `docs/IMPLEMENTATION.md`: realistic contemporary illustration, 2020s coastal research office, matte navy and pale ash wood, evening window light with warm task lighting, calm and uncluttered, every prop readable on a phone. No people in the scene, no UI overlays, no watermark. Fictional people only; do not depict real persons.

**Text rule:** anything the player must read exactly (names, numbers, dates, tables, handwriting that carries a clue) is drawn by the UI in HTML on top of the image, not painted into it. Leave a clean area where that text will sit. Decorative text can be illegible.

Formats: WebP. Scene 1536×1024 (3:2). Close-ups 1024×1024 unless noted. Put files under `src/assets/ch01/` so Vite bundles and precaches them.

## The office scene (`art.office`)

Update the current office image so it contains these interactive props, each clearly separated so a hotspot can sit over it:

| Hotspot | Prop | Notes |
|---|---|---|
| `hs.photo` | Framed team photo on the desk | Small in the scene; detail is in the close-up. |
| `hs.calendar` | Wall calendar | New. Replaces the coastline chart with three pins, which would spoil later chapters. |
| `hs.plaque` | Small desk plaque | New. |
| `hs.coffee` | Coffee cup, half full | New. Mentioned in the opening call. |
| `hs.bookshelf` | Bookshelf with a brass bookend | Exists. |
| `hs.safe` | Wall or floor safe with four number dials | New. |
| `hs.computer` | Desktop computer | Exists. |
| `hs.radio` | Radio receiver with a red message light | New, or restyle the existing recorder into a radio. |
| `hs.wallscreen` | Large wall display | Exists (the research base map). Must also work dark: the UI dims it until 1.3 is solved, or provide a dark variant. |
| `hs.door` | Laboratory door | Exists. Always locked in Chapter 1. |

The desk phone and the tablet can stay as non-interactive decoration. `hs.summary` is not drawn; the UI places a "NOVA's summary" card itself.

After the art is final, fill each `hs.*` rect in `content/assets.json` as percentages of the image: `{ "x": 12.5, "y": 40, "w": 10, "h": 14 }`.

## Close-ups

| Asset | Content | Text drawn by the UI on top |
|---|---|---|
| `art.photo.front` | Four researchers standing side by side, each with a badge. Left to right: Kim, Orion, Diaz, Ruiz. | Badge names and numbers: Kim 4, Orion 6 (and "Team Lead"), Diaz 9, Ruiz 2. |
| `art.photo.back` | Back of the same photo, plain card. | Handwriting: "Year one of our new project · 2018" |
| `art.calendar` | December 2026 wall calendar page. | Dec 18 circled with "DS 07:00"; Wednesday Dec 16 "Team meeting". |
| `art.plaque` | Desk plaque. | "Trust only records you can check twice." |
| `art.coffee` | Coffee cup, half full, on the desk. | — |
| `art.bookshelf` | Shelf of binders with a brass bookend; a thin binder tucked behind it. | — |
| `art.binder` | Open binder page. | The 5×5 letter table (from puzzle 1.9 data). |
| `art.safe` | Safe front, four dials, closed. | Sticky note: "Our badges, in the order we joined." |
| `art.safe.open` | Same safe, open, empty shelf. | — |
| `art.compass` | Brass handheld instrument with three empty sockets and a small screen. Use the [campaign-wide Star Compass reference](star-compass.md). | Screen text "NO RELAY SIGNAL". |
| `art.card` | Small handwritten card. | "When all three are home, the third goes before the first. The other two keep their order." |
| `art.radio` | Radio receiver front with dial and red light. | Frequencies (1.7 widget draws its own readout). |
| `art.roster` | Printed team list page. | Roster text from evidence `ev.roster`. |

The route map (1.4), the note pieces (1.5), the beep table (1.8) and the cipher table (1.9) are drawn by the UI, not as images.
