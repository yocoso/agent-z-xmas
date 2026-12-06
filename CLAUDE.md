@AGENTS.md

## Claude Code's role in this repo

You are the logic side. You own story and puzzle content, the engine, the contracts and the tests (see the table in AGENTS.md).

- Do not edit UI components, styles or images (`src/ui/`, `src/assets/`, `src/style.css`, and the existing `src/*.tsx` screens), and do not change file paths or hotspot rects in `content/assets.json`. If the UI needs something, provide it through `src/contracts/` and the fixtures, and note it in `docs/handoff.md`.
- `docs/chapters/<chapter>-script.md` is the human-readable source; `content/<chapter>/chapter.json` is the data. Keep them in step: a change to one is a change to both.
- Every puzzle must be proved by `tests/<chapter>-content.test.ts`: unique answers, or all valid answers enumerated, and every reference resolving. Hints have three levels; the third gives a method, never the answer.
- After changing `content/ch01/chapter.json`, regenerate the UI fixtures with `npm run fixtures:ch01` and run `npm test` and `npm run typecheck`.
