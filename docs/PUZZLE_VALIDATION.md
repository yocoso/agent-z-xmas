# Puzzle validation

| Puzzle | Automated method | Result |
| --- | --- | --- |
| PIN | Enumerate all 10,000 four-character digit strings, require unique digits and apply the full attempt log. | Only 5281 fits. |
| Scout | Enumerate bidirectional walks within the reserve-adjusted budget. Require the ordered stops and final destination. | Only Dock → Junction → Workshop → Junction → Comms → Control → Exit fits the revised fixture. A raised-budget test accepts alternate solutions. |
| Polybius | Decode each pair from the table, validate full string and I/J equivalence. | ENDEAVOUR. |
| Compass fixture | Enumerate all 32 selections and reject infeasible choices before comparing recovery. | Two optima, 26 recovery at 17 energy each. |
| Cargo fixture | Enumerate all 64 selections and reject infeasible manifests before comparing value. | Two optima, 25 value with 90/12 or 95/12. |

## Reasoning checks

The first two PIN rows partition the four digits across 1–4 and 5–8, ruling out 0 and 9. The third fixes membership of 2 and 5 without their guessed positions. Checking the two remaining positions against the four rows leaves 5281. The cheapest route to the Workshop via Junction costs 4. Returning through Junction to Comms costs 5; the direct Workshop–Comms tunnel costs 7. Comms → Control → Exit costs 6. The full route spends 15 and retains 3. The next-shortest candidate costs 17 and misses the reserve. In the radio message, 15 gives E, 33 gives N and 14 gives D by row–column lookup.

Validate dependency cycles and references with the engine suite. Save tests cover deduction marks and hypothesis notes in addition to existing drafts, hints and progress. The host-independent build check exercises the generated worker’s cache, offline shell and range behavior. Playwright covers the real browser flows and is pending execution on this host. Independent human solves, timing and iPhone airplane-mode runs are separate release checks.

## Expanded Day 1

- Enumerate physical circuit orientations, folding equivalent straight-wire rotations. The lab has one connected layout with all wire ends sealed and all ports energized.
- Enumerate signal day/colour assignments against the five declarative clues. There is one unique file.
- Check that the maintenance route accepts more than one feasible path, applies each battery at most once, caps charge at eight, and terminates at the antenna.
- Play through all three room graphs in the rules test, including the witness-report gate, independent lab branches, collected evidence, paused route draft, final case-board gate and cascading reset.
