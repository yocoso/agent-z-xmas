# Agent Z — repository instructions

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
