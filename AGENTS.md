# Agent Z — repository instructions

## Current direction and who does what

The story now follows `docs/STORY_OUTLINE.md` (parent's outline) and the finished chapter scripts in `docs/chapters/`. Where they conflict with older design docs, the chapter scripts win. Chapter 1 is scripted in `docs/chapters/ch01-script.md`; the existing Day 1 code predates it and will be replaced.

Two AI agents work in this repo with separate areas. Stay inside yours.

| Area | Owner | Files |
| --- | --- | --- |
| Story, puzzle data, answers, dialogue, unlocks, saves, engine, tests | Logic side (Claude Code) | `docs/chapters/`, `content/` (except asset paths and hotspot rects), `src/contracts/`, `src/engine/`, `tests/` |
| Layout, widgets, styling, images, hotspot positions | UI side (Codex) | `src/ui/`, `src/assets/`, `src/style.css`, `docs/ui/`, `docs/art/`, file paths and `rect` values in `content/assets.json` |

- **To build a new chapter, follow `docs/CHAPTER_PLAYBOOK.md`** (script template, puzzle-type patterns, the mistakes the parent already corrected in Chapter 1).
- **UI rules and parent preferences live in `docs/UI_GUIDELINES.md`.** Both sides read it before building or changing any screen or puzzle, and both add what they learn to it (one shared file, no copies).
- The contract between the two is `src/contracts/view.ts` (what the UI renders and sends back) and `src/contracts/chapter.ts` (content types). Only the logic side changes contracts. The UI side asks for changes in `docs/handoff.md`.
- If you are Codex: start with `docs/ui/ch01-ui-spec.md` and `docs/art/ch01-art-brief.md`, and build against `content/ch01/fixtures/views.json`. Keep the existing visual style. Never put answer checking, unlock rules or dialogue text in UI code.
- Both sides log handoffs, requests and finished work in `docs/handoff.md`, newest first.
- Work on separate git branches and keep commits within your own area.

Read `docs/GAME_DESIGN.md` before implementation. The player is a nine-year-old; the player-facing experience is English, the parent can use English or Chinese. Do not invent or change canonical clues, answers or plot facts without updating the design and tests. Keep future content separate from implemented content. Do not claim unfinished chapters are playable.

## Engineering constraints
- Offline-first, mobile-first React + TypeScript + Vite PWA. No account, tracking, backend, or runtime LLM requirement for the initial release. No API key in client code.
- Story narration with local audio assets and optional device TTS; always provide a text fallback. Voice input is optional, not a required path. Test on real iPhone Safari and installed PWA before travel; desktop browser simulation does not establish iOS compatibility.
- Deterministic, data-driven puzzle state machine. Stable IDs, typed schemas, prerequisite validation, multiple valid solutions where applicable, three escalating hints, parent-only skip/reset/unlock and local evidence journal.
- Audio-first, screen-assisted. Large tap targets, readable static diagrams, no rapid animations or long visual sequences, no mandatory timers. Pausing and resuming must preserve all puzzle state. Never require screen use when the child feels motion sick.
- Core app and all required assets cached before departure. Expose download/cache status; ensure the entire campaign can be verified in airplane mode after installation. Do not assume browser storage cannot be evicted. Provide progress export/import.
- No real-world clue requires visiting a restricted location, touching ship equipment, wandering independently, or collecting anything in the sea. Real-world observations are optional and always have simulated alternatives.
- No raw child audio retention; no personal identifiers in telemetry or requests.

## Delivery and checks
Implement a small vertical slice first: Day 1 briefing, explorable office, three linked puzzles from `content/day1-slice.json`, evidence journal, hints, save/resume and offline shell. Use the supplied puzzle answers and verify them with automated tests. Keep all other chapters marked planned, not playable. Add clear instructions to run and deploy the app. Use Vitest for validators and Playwright for gameplay and offline smoke tests. Run build, typecheck and tests; document failures honestly. Do not turn the game into a sequence of unrelated quiz screens. No remote push or deployment without explicit permission.
