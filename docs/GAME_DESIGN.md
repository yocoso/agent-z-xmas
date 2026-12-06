# Agent Z: The Voyager Conspiracy

## Product
A private, English-language, ten-day narrative puzzle adventure for a nine-year-old during a family Christmas trip (December 19–28, 2026). Inspired by a successful nine-stage birthday treasure hunt. The player should discover clues and decide what to investigate, rather than simply answer successive questions. Ordinary puzzles should take roughly 3–5 minutes, harder set pieces 8–15 minutes, calibrated by playtesting, not by school grade. Use short visual references and mostly audio narration. Car chapters can pause every 15–20 minutes. No forced timers or penalties for hints.

## Story canon (fiction)
In a fictional account of the real Endeavour mission STS-134, three unusual signals are discovered. Dr. Orion builds a Star Compass in 2018 to reconstruct the location of a secret research station. In 2026, the research assistant Navigator falsifies records to obtain exclusive control of the archive. Orion locks the archive and leaves a trail. Navigator initially helps Agent Z and needs him to recover the cores. The player uncovers the deception through independent evidence, not merely a dramatic reveal. Orion is safe. The climax lets the player protect the archive and explain how to redesign Navigator responsibly. The research station, signals and conspiracy are invented; no real ship or museum system is involved.

## Campaign schedule (family-provided itinerary; confirm any real-world exhibit access and port timing separately)
| Date | Chapter | Actual context | Gameplay | Target |
|---|---|---|---|---|
| Dec 19 | The Intercepted Message | San Jose to LA | Virtual office exploration, lock deduction, cipher, resource/path puzzles, witness statements, discovery of Endeavour and Voyager | 90–120 min including story/exploration/breaks |
| Dec 20 | The Forgotten Flight | California Science Center visit | Optional exhibit observations, flight archive reconstruction, fictional cargo optimization; unlock STS-134 and port sequence | 20–30 min |
| Dec 21 | Welcome Aboard | Voyager of the Seas embarkation | Optional public signs and ship orientation, virtual route planning; introduce Navigator | 15–20 min |
| Dec 22 | The Broken Compass | Sea day | Restore fictional radio circuitry, constrained energy allocation, signal decoding | 30–40 min |
| Dec 23 | The Gate Between Two Worlds | Cabo San Lucas arch excursion | Optional arch observation, simulated sensor triangulation, spatial constraints; EARTH core 8 | 20–30 min |
| Dec 24 | The City That Remembers | Mazatlan old town | Optional architecture observation, timeline and forged records; TIME core 7; evidence of altered timestamp | 20–30 min |
| Dec 25 | The Secret Beneath the Waves | Puerto Vallarta snorkeling | Christmas package 871, marine observation after activity, simulated sensor investigation; LIFE core 3 | 20–30 min |
| Dec 26 | The Double Agent | Sea day | Interview suspects, correlate independent evidence, reveal Navigator identity and motive | 30–45 min |
| Dec 27 | The Invisible Station | Sea day | Reorder cores, virtual station map, valves/power/airlock sequence, Orion recording | 30–45 min |
| Dec 28 | The Final Coordinates | LA to San Jose | Multi-stage case reconstruction, accumulated evidence, final archive and physical treasure after parking | 90–120 min including breaks |

## Canonical dependencies
- Day 1 records a warning: move the third core before the first, preserving the relative order of the other two. Store in journal rather than requiring memorization. Also store suspect statements and cipher reference.
- Day 2 records mission identifier STS-134 (real mission identifier). Provide simulated archive if the spacecraft/exhibit is not available. Do not require the exhibit to show a specific label.
- Day 5 EARTH = 8; Day 6 TIME = 7; Day 7 LIFE = 3. Each core should unlock a meaningful capability or piece of evidence, not just a number. The numbers are fictional.
- Christmas package: EARTH, TIME, difference = 871. Physical package optional, simulated replacement available.
- Day 6 timeline: signal 2011, Compass completed 2018, lock 2026. Navigator claims it used the completed device in 2017; discrepancy requires investigation.
- Day 1 witness conflict: assistant says Orion departed at 9:00; driver says pickup at 8:30 and no return. Neither is automatically proven dishonest. Day 8 independent records corroborate pickup and show the assistant identifier N-01 matches Navigator. Motive should be supported by a recovered access request/audit trail, not guessed from suspicious behavior alone.
- Core order: LIFE, EARTH, TIME = 387. Final archive code: 134387. Physical home treasure code: 387; physical final clue only after parking.
- Day 1 may preview the three-port route; do not spoil the later identity reveal. Do not gate progress on actual port arrival, connectivity, clock timezone, or exact GPS position; use parent unlock/date suggestion.

## Puzzle library to build
PIN deduction (Mastermind exact/misplaced feedback), static room exploration, Polybius cipher (row then column, I/J combined), graph routes with energy/required stops, resource optimization, logic-grid deduction, circuit rotations, visual pattern deduction, virtual container/valve puzzles, timeline reconstruction, fixed-fact suspect interviews, sound patterns with a visual accessibility fallback, final multi-clue composition. Use unique solutions or explicitly accept all valid solutions. Avoid trivial arithmetic, unsupported guesswork, repeated filler, long transcription and visually busy screens. Math should use elementary operations with richer constraints. Integrate outcomes into the story: e.g. a safe contains a codebook that makes a recorded transmission decipherable.

## Interaction model
Map/room with inspectable objects and partial prerequisites; narrated interactions; compact puzzle widgets; journal of discovered clues with replay; inventory; three-level hints (direction, strategy, explicit next step), no forced timers; local save at every state transition; resume at current scene; parent controls and simulated physical tasks. Do not make future clues accessible through the player-facing journal. Parent mode is a convenience, not a security boundary against someone inspecting source code.

## Phase 1 scope
The three puzzles in `content/day1-slice.json` constitute a 15–25 minute prototype, not the entire Day 1. Add brief narration, exploration and evidence connections. Test on iPhone before extending. Later phases expand both driving chapters into larger room graphs and author remaining days. The schedule and puzzle ideas above are a design brief, not finalized, validated content for every chapter. The original simple 63-question list is superseded by this design standard.

## Acceptance
- All three prototype puzzles are reachable and solvable; a wrong answer provides non-spoiling feedback, hints are optional, prerequisites enforced.
- Pause/reload/resume, journal, reset, optional speech/text fallback all work.
- Core offline gameplay works after precaching (verify in airplane mode on actual iPhone); no LLM calls needed.
- Automated validation of puzzle solution(s), graph dependencies, content references, and end-to-end happy path; test multiple valid cases for optimization puzzles when implemented.
- Future chapters clearly labeled planned. No invented real-world observations or guaranteed museum/port access.

## Director’s campaign plan

[Campaign direction](CAMPAIGN_DIRECTION.md) develops the character arcs, chapter handoffs, reveal sequence, and validation gates for the ten-day campaign. The implemented Day 1 slice keeps the approved PIN and cipher and increases the complexity of the Scout route. Later concepts are documented separately from playable content.

## Approved quality baseline

Use the [parent-approved reference](PUZZLE_QUALITY_REFERENCE.md) for difficulty, interaction and audio requirements. See the [story bible](STORY_BIBLE.md), [puzzle design](PUZZLE_DESIGN.md), [validation](PUZZLE_VALIDATION.md), [content schema](CONTENT_SCHEMA.md) and [progress tracker](PROGRESS.md).

## Revised office flow

After a successful submission the office records the completed investigation and shows a short discovery with replay. The player returns to the office before choosing the next lead. The terminal activates the wall map, the Scout recovers Orion’s bookshelf note, and the player finds the binder behind the brass bookend. The radio presents the raw number pairs. The binder is available from the bookshelf and journal, and hints introduce the row/column method if needed.

The new Scout map requires the Workshop battery before Comms, then the Control upload before leaving the base. It starts at 18 energy and must finish with 2 or more. Older completed Scout routes remain in the journal as previous-map solutions. Unfinished drafts from the original map restart on the revised map.

## Expanded playable first day

After the office tape is decoded, Agent Z logs both witness statements and reports their discrepancy to HQ. An unknown party opens the lab remotely. The lab presents a rotatable circuit panel, a signal logic grid and a Scout camera. The maintenance route uses single-use batteries, capped charge and a toolkit to restore the antenna. The antenna tape and coastline chart connect Voyager to the cores. The final case board requires actual evidence from the office, lab and antenna. HQ connects Endeavour to the next day’s visit and Voyager to the family’s trip. The office login and decoded tape remain saved for players upgrading from the shorter office slice.
