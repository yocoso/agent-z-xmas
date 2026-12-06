# Content schema

## Playable Day 1

`content/day1-slice.json` defines the chapter, language, briefing and ending. Each object has a stable ID, label, description and optional room, destination, unlock dependency and puzzle reference. Each puzzle has a stable ID, prompt, prerequisite IDs, required evidence IDs, reciprocal unlock IDs, three hints and a reward. Prerequisites are checked on dispatch and import.

| Kind | Data | Draft |
| --- | --- | --- |
| `pin-deduction` | Attempt rows, canonical answer | Digit string, optional candidate and elimination marks |
| `graph-route` | Labeled nodes, weighted links, order, energy, reserve and optional single-use battery packs/capacity | Ordered node IDs |
| `choice` | Named choices and feedback | Choice ID |
| `circuit` | Board dimensions, masks, starting turns and external ports | Array of rotation offsets |
| `logic-grid` | Entities, categories and declarative clues | Row-major values |
| `evidence-match` | Questions and accepted evidence IDs | One collected card ID per question |
| `polybius` | Grid, message coordinates, canonical answer | Text with optional blank segments during editing |

`content/day1-evidence.json` attaches titled evidence to an inspected object or completed puzzle. Inventory is derived from rewards. The version-one backup accepts older records that omit deduction marks and freeform investigation notes. Notes remain in local saves and user-initiated exports.

## Planned selections

`content/optimization-benchmarks.json` holds authoring fixtures. A selection has cost dimensions matching the capacity limits, distinct items, values, mandatory item IDs, groups requiring at least one item, item dependency pairs and exclusive groups. The generic evaluator returns totals and feasibility. The bounded enumerator returns every optimal selection for the authoring checks. These fixtures have no playable scene references yet.

Future chapters should author explicit scenario IDs, evidence and scene gates, separate historical and fictional entries, and equivalent simulated/physical context paths. Dates belong to the itinerary and do not replace prerequisites.
