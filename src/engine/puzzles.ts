/**
 * Puzzle rules: empty drafts, whether a draft is complete enough to submit, and answer checks.
 * Pure functions; no story text here.
 */
import type {
  ClueLockPuzzle, ClueTest, CompassRepairPuzzle, FieldCheckPuzzle, RecordAuthPuzzle, MapSignal, MatchTest, SignalMapPuzzle, SignalMatchPuzzle,
  CodeEntryPuzzle, DialLockPuzzle, EvidenceFilterPuzzle, GridCipherPuzzle, LookupFillPuzzle, PinPuzzle, Puzzle,
  RoutePuzzle, RuleId, RuleTablePuzzle, SequencePuzzle, SortPuzzle, TextComparePuzzle, TunerPuzzle, ReefSimPuzzle, CubeSide, NegotiationPuzzle,
  LayerPose, LayerStackPuzzle, StackCheckId,
} from '../contracts/chapter'
import type { Drafts } from '../contracts/view'
import { isStorm, stormCanSubmit, stormCheck, stormDraft } from './storm'

/** What a rule card makes of three readings (2.3). */
export function applyRule(rule: RuleId | string, row: [number, number, number]): number {
  const [a, b, c] = row
  const sorted = [...row].sort((x, y) => x - y)
  switch (rule) {
    case 'sum': return a + b + c
    case 'range': return sorted[2] - sorted[0]
    case 'middle': return sorted[1]
    case 'max-minus-first': return sorted[2] - a
    default: return NaN
  }
}

/** Does a code fit one clue? (3.1) */
export function clueFits(test: ClueTest, code: string): boolean {
  const d = [...code].map(Number)
  if ('same' in test) return Math.max(...d.map(x => d.filter(y => y === x).length)) === test.same
  if ('sum' in test) return d.reduce((a, b) => a + b, 0) === test.sum
  const odd = d.map((x, i) => (x % 2 ? i : -1)).filter(i => i >= 0)
  return odd.length === 1 && odd[0] === test.onlyOddAt
}

/** Memory blocks (4.1) whose three numbers do not add up to their check number (0-based). */
export function brokenBlocks(p: CompassRepairPuzzle): number[] {
  return p.blocks.map((b, i) => (b[0] + b[1] + b[2] === b[3] ? -1 : i)).filter(i => i >= 0)
}

/** Does a match (4.2) fit one clue? `port` and `color` map each signal to a port id and a colour id. */
export function matchFits(p: SignalMatchPuzzle, test: MatchTest, port: Record<string, string | null>, color: Record<string, string | null>): boolean {
  const n = (sig: string) => p.ports.findIndex(x => x.id === port[sig]) + 1
  const byColor = (c: string) => p.signals.find(sig => color[sig] === c)
  if ('colorAtPort' in test) { const sig = p.signals.find(x => n(x) === test.colorAtPort.port); return Boolean(sig) && color[sig!] === test.colorAtPort.color }
  if ('portLater' in test) return n(test.portLater.signal) > n(test.portLater.than)
  if ('colorRightAfter' in test) { const a = byColor(test.colorRightAfter.color), b = byColor(test.colorRightAfter.after); return Boolean(a && b) && n(a!) === n(b!) + 1 }
  return color[test.notColor.signal] !== test.notColor.color
}

/** Every signal has a port and a colour, each used once. */
export function matchComplete(p: SignalMatchPuzzle, d: { port: Record<string, string | null>; color: Record<string, string | null> }): boolean {
  const ports = p.signals.map(s => d.port[s]), colors = p.signals.map(s => d.color[s])
  return ports.every(Boolean) && colors.every(Boolean) && new Set(ports).size === p.signals.length && new Set(colors).size === p.signals.length
}

/** Index of the first clue a code does not fit, or -1. */
export function firstUnmetClue(p: ClueLockPuzzle, code: string): number {
  return p.clues.findIndex(c => !clueFits(c.test, code))
}

/**
 * A signal's line on the map (3.2): from the ship's cell, one step at a time along the arrow, until it reaches a
 * coast point or leaves the map. `cells` are the steps taken (the hit point's cell included).
 */
export function traceLine(p: SignalMapPuzzle, from: [number, number], signal: MapSignal): { cells: [number, number][]; hit: string | null } {
  const cells: [number, number][] = []
  let [x, y] = from
  for (;;) {
    x += signal.dir[0]; y += signal.dir[1]
    if (x < 0 || y < 0 || x >= p.size || y >= p.size) return { cells, hit: null }
    cells.push([x, y])
    const point = p.coast.find(c => c.x === x && c.y === y)
    if (point) return { cells, hit: point.id }
  }
}

/** How many digits a backup record (6.1) is missing, and the year once they are filled in, in order. */
export const missing = (pattern: string) => [...pattern].filter(c => c === '?').length
export function fillPattern(pattern: string, digits = ''): string {
  let k = 0
  return [...pattern].map(c => (c === '?' ? digits[k++] ?? '?' : c)).join('')
}

/** The matrix cell for a two-digit pair (6.1): the first digit is the row, the second the column. */
export const decodePair = (matrix: string[][], pair: string) => matrix[Number(pair[0])]?.[Number(pair[1])] ?? ''

export const sameCell = (a: [number, number] | undefined, b: [number, number]) => Boolean(a) && a![0] === b[0] && a![1] === b[1]

/**
 * 8.1: the step of the talk. 'ask': questions still to ask; 'offer': every question asked, an offer to choose and confirm;
 * 'end': an offer made (or the Day 3 summary sent), so the talk can end.
 */
export function talkStep(p: NegotiationPuzzle, played: string[]): 'ask' | 'offer' | 'end' {
  if (!p.cards.filter(c => c.kind === 'ask').every(c => played.includes(c.id))) return 'ask'
  return p.cards.some(c => c.kind === 'offer' && played.includes(c.id)) ? 'end' : 'offer'
}

export function emptyDraft(p: Puzzle): unknown {
  if (isStorm(p)) return stormDraft(p)
  switch (p.type) {
    case 'layer-stack': return {
      order: p.slots.map(() => null), pick: null, poses: Object.fromEntries(p.layers.map(l => [l.id, { turn: 0, flip: false }])), checked: null,
    } satisfies Drafts['layer-stack']
    case 'caller-check': return { asked: [], pick: null } satisfies Drafts['caller-check']
    case 'clue-lock': return { code: '0'.repeat(p.dials), deck: null } satisfies Drafts['clue-lock']
    case 'compass-repair': return { plan: null, tested: [], pick: null, flagged: [] } satisfies Drafts['compass-repair']
    case 'field-check': return { visit: null, labels: Object.fromEntries(p.map.areas.map(a => [a.id, null])) } satisfies Drafts['field-check']
    case 'negotiation': return { played: [] } satisfies Drafts['negotiation']
    case 'cube-key': return { pairs: p.example ? [[...p.example]] : [], pick: null, views: [], cube: { ...p.start } } satisfies Drafts['cube-key']
    case 'observation': return { visit: null, picks: Object.fromEntries(p.questions.map(q => [q.id, []])) } satisfies Drafts['observation']
    case 'reef-sim': return { rules: [], plan: null, day: 0, asking: false } satisfies Drafts['reef-sim']
    case 'record-auth': return {
      year: '', visit: null, backup: false, report: Object.fromEntries(p.report.fields.map(f => [f.id, ''])), unique: null,
      digits: Object.fromEntries(p.records.map(r => [r.id, ''])), cells: [], key: '',
    } satisfies Drafts['record-auth']
    case 'signal-match': return {
      ran: [], port: Object.fromEntries(p.signals.map(s => [s, null])), color: Object.fromEntries(p.signals.map(s => [s, null])),
    } satisfies Drafts['signal-match']
    case 'signal-map': return {
      lighthouse: false, verify: null, placed: {}, picked: {},
      settings: Object.fromEntries(p.settings.map(x => [x.id, true])),
    } satisfies Drafts['signal-map']
    case 'code-entry': return '' satisfies Drafts['code-entry']
    case 'text-compare': return { selected: [], table: {}, guess: null } satisfies Drafts['text-compare']
    case 'rule-table': return { trials: [], rule: null, checks: {} } satisfies Drafts['rule-table']
    case 'sort': return Object.fromEntries(p.items.map(i => [i.id, null])) satisfies Drafts['sort']
    case 'pin-deduction': return { code: '', marks: {}, positions: {} } satisfies Drafts['pin-deduction']
    case 'evidence-filter': return { challenge: null, slots: Array(p.slots).fill(null), greyed: [], pick: null } satisfies Drafts['evidence-filter']
    case 'graph-route': return [p.start] satisfies Drafts['graph-route']
    // The pieces start in their authored (shuffled) order and are dragged into place
    case 'sequence': return p.pieces.map(piece => piece.id) satisfies Drafts['sequence']
    case 'dial-lock': return '0'.repeat(p.dials) satisfies Drafts['dial-lock']
    case 'tuner': return p.min satisfies Drafts['tuner']
    case 'lookup-fill': return Array(p.groups.length).fill(null) satisfies Drafts['lookup-fill']
    case 'grid-cipher': return { letters: Array(p.message.length).fill(null), followUp: null } satisfies Drafts['grid-cipher']
  }
}

/** Energy spent by a walk, or null if two stops are not connected. */
export function routeCost(p: RoutePuzzle, walk: string[]): number | null {
  let cost = 0
  for (let i = 1; i < walk.length; i++) {
    const edge = p.edges.find(([a, b]) => (a === walk[i - 1] && b === walk[i]) || (b === walk[i - 1] && a === walk[i]))
    if (!edge) return null
    cost += edge[2]
  }
  return cost
}

/**
 * Walk a route with chargers (5.2): power left at the end, whether it ever ran out, and chargers used. Each charger
 * adds its power the first time it is reached, never above `capacity`. Without chargers this is energy minus cost.
 */
export function routeWalk(p: RoutePuzzle, walk: string[]): { remaining: number; ranOut: boolean; used: string[] } {
  let power = p.energy, ranOut = false
  const used: string[] = []
  for (let i = 1; i < walk.length; i++) {
    const edge = p.edges.find(([a, b]) => (a === walk[i - 1] && b === walk[i]) || (b === walk[i - 1] && a === walk[i]))
    power -= edge ? edge[2] : Infinity
    if (power < 0) ranOut = true
    const boost = p.chargers?.[walk[i]]
    if (boost && !used.includes(walk[i]) && power >= 0) { used.push(walk[i]); power = Math.min(p.capacity ?? Infinity, power + boost) }
  }
  return { remaining: power, ranOut, used }
}

export function routeVisitsInOrder(p: RoutePuzzle, walk: string[]): boolean {
  let k = 0
  for (const stop of walk) if (stop === p.requiredOrder[k]) k++
  return k === p.requiredOrder.length
}

const same = (a: number, b: number) => Math.abs(a - b) < 0.05
const letter = (cell: string) => cell.split('/')

/** Can the submit button be pressed? */
export function canSubmit(p: Puzzle, draft: unknown, stage?: string): boolean {
  if (isStorm(p)) return stormCanSubmit(p, draft, stage)
  switch (p.type) {
    case 'field-check': {
      const d = draft as Drafts['field-check']
      return stage === 'label' && Object.values(d.labels).every(Boolean)
    }
    case 'layer-stack': {
      const d = draft as Drafts['layer-stack']
      return stage === 'order' || stage === 'build' ? d.order.every(Boolean) && new Set(d.order).size === d.order.length : stage === 'pair' || stage === 'time'
    }
    case 'caller-check': {
      const d = draft as Drafts['caller-check']
      return stage === 'prove' && Boolean(d.pick)
    }
    // 8.1 moves on through card events only
    case 'negotiation': return stage === 'offer' && p.cards.some(c => c.kind === 'offer' && c.id === (draft as Drafts['negotiation']).pick)
    case 'cube-key': {
      const d = draft as Drafts['cube-key']
      if (stage === 'pairs') return d.pairs.length === p.solution.opposites.length
      if (stage === 'views') return d.views.length > 0
      return stage === 'turn'
    }
    case 'observation': {
      const d = draft as Drafts['observation']
      return stage === 'card' && p.questions.every(q => (d.picks[q.id]?.length ?? 0) >= p.solution.perQuestion)
    }
    // 7.2: send the goal, or update the rules (no rules ticked gets NOVA's reminder); the days are stepped by events
    case 'reef-sim': return stage === 'goal' || stage === 'rules'
    case 'record-auth': {
      const d = draft as Drafts['record-auth']
      if (stage === 'claim') return d.year.length === 4
      if (stage === 'report') return p.report.fields.every(f => d.report[f.id]?.length === 4) && Boolean(d.unique)
      if (stage === 'restore') return p.records.every(r => d.digits[r.id]?.length === missing(r.pattern))
      return stage === 'decode' && d.key.length === p.solution.key.length
    }
    case 'compass-repair': {
      const d = draft as Drafts['compass-repair']
      if (stage === 'plan') return Boolean(d.plan)
      if (stage === 'diagnose') return Boolean(d.pick)
      if (stage === 'restore') return d.flagged.length > 0
      return stage === 'ready'
    }
    case 'signal-match': return stage === 'match'
    case 'clue-lock': {
      const d = draft as Drafts['clue-lock']
      if (stage === 'deck') return d.deck !== null
      return stage === 'board' || d.code.length === p.dials
    }
    case 'signal-map': {
      const d = draft as Drafts['signal-map']
      if (stage === 'verify') return Boolean(d.verify) && d.lighthouse
      return stage === 'settings'
    }
    case 'code-entry': return (draft as string).length > 0
    case 'text-compare': {
      const d = draft as Drafts['text-compare']
      if (stage === 'find') return d.selected.length > 0
      if (stage === 'decide') return p.solution.changed.every(i => d.table[i]?.before && d.table[i]?.after)
      return Boolean(d.guess)
    }
    case 'rule-table': {
      const d = draft as Drafts['rule-table']
      if (stage === 'rule') return Boolean(d.rule)
      // Sign lights up only when both checked rows agree with the rule
      if (stage === 'check') return p.checkRows.every(r => Number(d.checks[r]) === applyRule(p.solution.rule, p.rows[r]))
      return false
    }
    case 'sort': return Object.values(draft as Drafts['sort']).every(Boolean)
    case 'pin-deduction': return (draft as Drafts['pin-deduction']).code.length === p.length
    case 'evidence-filter': return stage === 'filter' && Boolean((draft as Drafts['evidence-filter']).pick)
    case 'graph-route': return (draft as Drafts['graph-route']).at(-1) === p.finish
    case 'sequence': return (draft as Drafts['sequence']).every(Boolean)
    case 'dial-lock': return (draft as string).length === p.dials
    case 'tuner': return true
    case 'lookup-fill': return (draft as Drafts['lookup-fill']).every(Boolean)
    case 'grid-cipher': {
      const d = draft as Drafts['grid-cipher']
      return stage === 'followUp' ? Boolean(d.followUp) : d.letters.every(Boolean)
    }
  }
}

/** On failure, `reason` is an event suffix: the engine fires `p.<puzzle>.<reason>` if a beat listens for it. */
export type Check = { ok: true } | { ok: false; reason?: string; vars?: Record<string, string> }

export function check(p: Puzzle, draft: unknown, stage?: string): Check {
  if (isStorm(p)) return stormCheck(p, draft, stage)
  switch (p.type) {
    case 'observation': return { ok: true }
    case 'negotiation': return { ok: true }
    case 'layer-stack': {
      const d = draft as Drafts['layer-stack']
      if (stage === 'order') return d.order.join() === p.solution.order.join() ? { ok: true } : { ok: false, reason: 'order' }
      if (stage === 'build') {
        if (d.order.join() !== p.solution.order.join()) return { ok: false, reason: 'order' }
        return stackMisses(p, d.poses, p.layers.length).length ? { ok: false, reason: 'loop' } : { ok: true }
      }
      const count = stage === 'pair' ? 2 : 3
      // With the dotted loop on screen, Check passes exactly when no square is off it
      const ok = p.miss ? stackMisses(p, d.poses, count).length === 0 : stackPasses(stackCounts(p, d.poses, count), stage === 'pair')
      return ok ? { ok: true } : { ok: false, reason: stage === 'pair' ? 'pair' : 'loop' }
    }
    case 'caller-check': {
      const d = draft as Drafts['caller-check']
      return d.pick === p.solution.real ? { ok: true } : { ok: false, reason: 'caller' }
    }
    case 'cube-key': {
      const d = draft as Drafts['cube-key']
      if (stage === 'pairs') {
        const key = (a: string, b: string) => [a, b].sort().join('|')
        const want = new Set(p.solution.opposites.map(([a, b]) => key(a, b)))
        return d.pairs.length === want.size && d.pairs.every(([a, b]) => want.has(key(a, b))) ? { ok: true } : { ok: false, reason: 'pairs' }
      }
      if (stage === 'views') {
        if (d.views.some(v => !p.solution.views.includes(v))) return { ok: false, reason: 'invalid' }
        return p.solution.views.every(v => d.views.includes(v)) ? { ok: true } : { ok: false, reason: 'missing' }
      }
      return d.cube.top === p.target.top && d.cube.front === p.target.front ? { ok: true } : { ok: false, reason: 'orientation' }
    }
    case 'reef-sim': {
      if (stage !== 'rules') return { ok: true }
      const decision = reefDecision(p, (draft as Drafts['reef-sim']).rules)
      return decision.kind === 'none' ? { ok: false, reason: 'norules' } : decision.kind === 'conflict' ? { ok: false, reason: 'conflict' } : { ok: true }
    }
    case 'field-check': {
      const q = p as FieldCheckPuzzle
      const d = draft as Drafts['field-check']
      const ok = Object.entries(q.solution.labels).every(([area, label]) => d.labels[area] === label)
      return ok ? { ok: true } : { ok: false, reason: 'label' }
    }
    case 'record-auth': {
      const q = p as RecordAuthPuzzle
      const d = draft as Drafts['record-auth']
      // The claim step never passes: a known year matches a real event but cannot say which one the record means
      if (stage === 'claim') return { ok: false, reason: q.known.includes(d.year) ? 'matched' : 'nomatch', vars: { year: d.year } }
      if (stage === 'report') {
        const want = q.solution.report
        const typed = q.report.fields.map(f => d.report[f.id])
        if (!q.report.fields.every(f => d.report[f.id] === want[f.id])) {
          // Both years found, but in each other's box
          const swapped = typed.length === 2 && typed[0] === want[q.report.fields[1].id] && typed[1] === want[q.report.fields[0].id]
          return { ok: false, reason: swapped ? 'swapped' : 'years' }
        }
        return d.unique === q.solution.unique ? { ok: true } : { ok: false, reason: 'unique' }
      }
      if (stage === 'restore') {
        const bad = q.records.find(r => fillPattern(r.pattern, d.digits[r.id]) !== q.solution.records[r.id])
        return bad ? { ok: false, reason: 'restore', vars: { n: bad.label } } : { ok: true }
      }
      return d.key.toUpperCase() === q.solution.key.toUpperCase() ? { ok: true } : { ok: false, reason: 'auth' }
    }
    case 'compass-repair': {
      const q = p as CompassRepairPuzzle
      const d = draft as Drafts['compass-repair']
      if (stage === 'plan' || stage === 'ready') return { ok: true }
      if (stage === 'diagnose') {
        // A part only counts once its test has been run
        if (!d.tested.includes(d.pick ?? '')) return { ok: false, reason: 'untested' }
        if (d.pick === q.solution.part) return { ok: true }
        const part = q.parts.find(x => x.id === d.pick)
        return { ok: false, reason: part?.ok ? 'passed' : 'downstream' }
      }
      const broken = brokenBlocks(q)
      const good = d.flagged.find(i => !broken.includes(i))
      if (good !== undefined) return { ok: false, reason: 'good-block', vars: { block: String(good + 1) } }
      return broken.every(i => d.flagged.includes(i)) ? { ok: true } : { ok: false, reason: 'missing' }
    }
    case 'signal-match': {
      const q = p as SignalMatchPuzzle
      const d = draft as Drafts['signal-match']
      if (!matchComplete(q, d)) return { ok: false, reason: 'incomplete' }
      const miss = q.clues.findIndex(c => !matchFits(q, c.test, d.port, d.color))
      return miss < 0 ? { ok: true } : { ok: false, reason: 'clue', vars: { clue: String(miss + 1) } }
    }
    case 'clue-lock': {
      const q = p as ClueLockPuzzle
      const d = draft as Drafts['clue-lock']
      if (stage === 'deck') return d.deck === q.solution.deck ? { ok: true } : { ok: false, reason: 'deck', vars: { deck: String(d.deck) } }
      if (stage === 'board') return { ok: true }
      if (d.code === q.solution.code) return { ok: true }
      // The first clue the code does not fit gets the answer (clue:0, clue:1, ...)
      const miss = firstUnmetClue(q, d.code)
      const sum = String([...d.code].reduce((a, b) => a + Number(b), 0))
      return { ok: false, reason: miss >= 0 ? `clue:${miss}` : undefined, vars: { sum } }
    }
    case 'signal-map': {
      const q = p as SignalMapPuzzle
      const d = draft as Drafts['signal-map']
      if (stage === 'verify') return d.verify === q.solution.verify ? { ok: true } : { ok: false, reason: 'verify' }
      // Settings have no wrong answer; every other step moves on from the map, not from the button
      return { ok: stage === 'settings' }
    }
    case 'code-entry': {
      const q = p as CodeEntryPuzzle
      const code = draft as string
      if (code === q.solution.code) return { ok: true }
      return { ok: false, reason: q.known.includes(code) ? 'known' : 'unknown' }
    }
    case 'text-compare': {
      const q = p as TextComparePuzzle
      const d = draft as Drafts['text-compare']
      if (stage === 'find') {
        const want = [...q.solution.changed].sort().join()
        if ([...d.selected].sort().join() === want) return { ok: true }
        // A highlighted sentence that did not change gets its own answer; otherwise some changes are still missing
        return { ok: false, reason: d.selected.some(i => !q.solution.changed.includes(i)) ? 'find-extra' : 'find' }
      }
      if (stage === 'decide') {
        const ok = q.solution.changed.every(i => d.table[i]?.before === q.solution.decide[i].before && d.table[i]?.after === q.solution.decide[i].after)
        return ok ? { ok: true } : { ok: false, reason: 'decide' }
      }
      return { ok: Boolean(d.guess) }
    }
    case 'rule-table': {
      const q = p as RuleTablePuzzle
      const d = draft as Drafts['rule-table']
      if (stage === 'rule') return d.rule === q.solution.rule ? { ok: true } : { ok: false, reason: `rule:${d.rule}` }
      return { ok: canSubmit(p, draft, stage) }
    }
    case 'sort': {
      const d = draft as Drafts['sort']
      return { ok: (p as SortPuzzle).items.every(i => d[i.id] === p.solution.bucketOf[i.id]) }
    }
    case 'pin-deduction':
      return { ok: (draft as Drafts['pin-deduction']).code === (p as PinPuzzle).solution.code }
    case 'evidence-filter': {
      const q = p as EvidenceFilterPuzzle
      const pick = (draft as Drafts['evidence-filter']).pick
      if (pick === q.solution.folder) return { ok: true }
      const want = q.folders.find(f => f.id === q.solution.folder)!
      const got = q.folders.find(f => f.id === pick)
      if (!got) return { ok: false }
      if (got.lead !== want.lead) return { ok: false, reason: 'wrong:lead' }
      if (got.started !== want.started) return { ok: false, reason: 'wrong:started' }
      return { ok: false, reason: 'wrong:updated' }
    }
    case 'graph-route': {
      const q = p as RoutePuzzle
      const walk = draft as Drafts['graph-route']
      const cost = routeCost(q, walk)
      if (cost === null || walk[0] !== q.start || walk.at(-1) !== q.finish) return { ok: false }
      if (!routeVisitsInOrder(q, walk)) return { ok: false, reason: 'order' }
      // With chargers the power can go up again, so the walk itself decides what is left
      const left = q.chargers ? routeWalk(q, walk) : { remaining: q.energy - cost, ranOut: false }
      if (left.ranOut) return { ok: false, reason: 'no-power' }
      if (left.remaining < q.minimumRemaining) return { ok: false, reason: 'exit-short' }
      return { ok: true }
    }
    case 'sequence': {
      const order = (p as SequencePuzzle).solution.order
      const wrongAt = (draft as Drafts['sequence']).findIndex((id, i) => id !== order[i])
      // The first misplaced position, counted from 1 (a beat on p.<id>.misplaced can name it)
      return wrongAt < 0 ? { ok: true } : { ok: false, reason: 'misplaced', vars: { n: String(wrongAt + 1) } }
    }
    case 'dial-lock': {
      const code = draft as string
      const q = p as DialLockPuzzle
      if (code === q.solution.code) return { ok: true }
      return { ok: false, reason: q.watchedCodes.includes(code) ? `code:${code}` : undefined }
    }
    case 'tuner': {
      const q = p as TunerPuzzle
      if (same(draft as number, q.solution.frequency)) return { ok: true }
      // Tuning in to an ordinary station gets its own answer
      return { ok: false, reason: q.stations.some(st => same(st.frequency, draft as number)) ? 'station' : undefined }
    }
    case 'lookup-fill':
      return { ok: (draft as Drafts['lookup-fill']).join() === (p as LookupFillPuzzle).solution.values.join() }
    case 'grid-cipher': {
      const q = p as GridCipherPuzzle
      const d = draft as Drafts['grid-cipher']
      if (stage === 'followUp') return { ok: d.followUp === q.solution.followUp }
      const ok = q.message.every((n, i) => {
        const cell = q.grid[Math.floor(n / 10) - 1]?.[(n % 10) - 1] ?? ''
        return letter(cell).includes((d.letters[i] ?? '').toUpperCase())
      })
      return { ok }
    }
  }
}

// ---------- 7.2 reef ----------

export type ReefDecision = { kind: 'none' } | { kind: 'conflict' } | { kind: 'ask' } | { kind: 'plan'; plan: string }

/**
 * What NOVA does with the ticked rules. "Move away the eaters" and "keep everyone safe" cannot both be followed.
 * "Keep everyone safe" gives the plan that moves no one away; otherwise NOVA moves animals away (slowly with "small
 * changes"), and with "ask Agent Z" it asks first.
 */
export function reefDecision(p: ReefSimPuzzle, ruleIds: string[]): ReefDecision {
  const kinds = new Set(p.rules.filter(r => ruleIds.includes(r.id)).map(r => r.kind))
  if (!kinds.size) return { kind: 'none' }
  if (kinds.has('removeEaters') && kinds.has('keepAll')) return { kind: 'conflict' }
  if (kinds.has('keepAll')) return { kind: 'plan', plan: p.planIds.safe }
  if (kinds.has('ask')) return { kind: 'ask' }
  return { kind: 'plan', plan: kinds.has('slow') ? p.planIds.slow : p.planIds.first }
}

/** The answer to "may I move them away?": yes runs the moving plan; no gives the safe plan, unless a rule demands moving. */
export function reefAnswer(p: ReefSimPuzzle, ruleIds: string[], yes: boolean): { kind: 'refused' } | { kind: 'plan'; plan: string } {
  const kinds = new Set(p.rules.filter(r => ruleIds.includes(r.id)).map(r => r.kind))
  if (yes) return { kind: 'plan', plan: kinds.has('slow') ? p.planIds.slow : p.planIds.first }
  return kinds.has('removeEaters') ? { kind: 'refused' } : { kind: 'plan', plan: p.planIds.safe }
}

/** Species under their safe line on a day of a plan. */
export function reefBelow(p: ReefSimPuzzle, plan: string, day: number): string[] {
  const counts = p.plans[plan].days[day]
  return p.species.filter((sp, i) => counts[i] < sp.safe).map(sp => sp.id)
}

/** A plan passes when no species is ever under its safe line. */
export const reefPasses = (p: ReefSimPuzzle, plan: string) => p.plans[plan].days.every((_, d) => !reefBelow(p, plan, d).length)

// ---------- 8.2 cube key ----------

/** Roll or turn the cube a quarter turn, seen from the front: the face on one side moves to the next. */
export function turnCube(cube: Record<CubeSide, string>, move: 'up' | 'down' | 'left' | 'right'): Record<CubeSide, string> {
  const cycle: Record<typeof move, CubeSide[]> = {
    up: ['front', 'top', 'back', 'bottom'], down: ['top', 'front', 'bottom', 'back'],
    left: ['front', 'left', 'back', 'right'], right: ['front', 'right', 'back', 'left'],
  }
  const c = cycle[move]
  const next = { ...cube }
  c.forEach((from, i) => { next[c[(i + 1) % 4]] = cube[from] })
  return next
}

// ---------- 9.1 layer stack ----------

type Cell = 'X' | string
const STEP: Record<string, [number, number]> = { N: [-1, 0], E: [0, 1], S: [1, 0], W: [0, -1] }
const OPPOSITE: Record<string, string> = { N: 'S', S: 'N', E: 'W', W: 'E' }
const sides = (edges: string) => 'NESW'.split('').filter(e => edges.includes(e)).join('')

/** One quarter turn clockwise: the cell at (r, c) moves to (c, n-1-r) and its lines turn with it. */
function rotateCells(cells: Record<string, Cell>, n: number): Record<string, Cell> {
  const turn: Record<string, string> = { N: 'E', E: 'S', S: 'W', W: 'N' }
  return Object.fromEntries(Object.entries(cells).map(([k, v]) => [`${k[1]}${n - 1 - Number(k[0])}`, v === 'X' ? v : sides([...v].map(e => turn[e]).join(''))]))
}
/** Left-right flip: the cell at (r, c) moves to (r, n-1-c); east and west swap. */
function flipCells(cells: Record<string, Cell>, n: number): Record<string, Cell> {
  const mirror: Record<string, string> = { N: 'N', S: 'S', E: 'W', W: 'E' }
  return Object.fromEntries(Object.entries(cells).map(([k, v]) => [`${k[0]}${n - 1 - Number(k[1])}`, v === 'X' ? v : sides([...v].map(e => mirror[e]).join(''))]))
}

/** A layer's cells in a pose: `turn` quarter turns clockwise, then a flip. */
export function poseCells(cells: Record<string, Cell>, pose: LayerPose, n: number): Record<string, Cell> {
  let out = cells
  for (let i = 0; i < ((pose.turn % 4) + 4) % 4; i++) out = rotateCells(out, n)
  return pose.flip ? flipCells(out, n) : out
}

/** The pose after pressing Turn ↻ (a quarter turn clockwise of what is shown) or Flip ⇋. */
export function movePose(pose: LayerPose, move: 'turn' | 'flip'): LayerPose {
  if (move === 'flip') return { turn: pose.turn, flip: !pose.flip }
  // Turning a flipped picture clockwise is the same as flipping a picture turned the other way
  return { turn: (pose.turn + (pose.flip ? 3 : 1)) % 4, flip: pose.flip }
}

/**
 * What the Compass counts for a stack (layers top first): solid blocks on the same square, squares where lines cross
 * or split (three or four sides), line ends that run off the board or into a block, loose ends, and separate pieces.
 */
export function stackPicture(layers: Record<string, Cell>[], n: number): Record<StackCheckId, number> {
  const visible = new Map<string, Set<string>>()
  const covered = new Set<string>()
  let overlaps = 0
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const k = `${r}${c}`
    const edges = new Set<string>()
    let solids = 0
    for (const layer of layers) {
      const v = layer[k]
      if (v === 'X') solids++
      else if (v && solids === 0) for (const e of v) edges.add(e)
    }
    if (solids) covered.add(k)
    if (solids > 1) overlaps++
    if (edges.size) visible.set(k, edges)
  }
  let branches = 0, blocked = 0, loose = 0
  const next = (k: string, e: string) => [Number(k[0]) + STEP[e][0], Number(k[1]) + STEP[e][1]] as const
  for (const [k, edges] of visible) {
    if (edges.size > 2) branches++
    // A half line stops at the centre of its square: that is a loose end too
    if (edges.size === 1) loose++
    for (const e of edges) {
      const [r, c] = next(k, e)
      if (r < 0 || c < 0 || r >= n || c >= n) { blocked++; continue }
      const there = `${r}${c}`
      if (visible.get(there)?.has(OPPOSITE[e])) continue
      if (covered.has(there)) blocked++
      else loose++
    }
  }
  let pieces = 0
  const seen = new Set<string>()
  for (const k of visible.keys()) {
    if (seen.has(k)) continue
    pieces++
    const todo = [k]
    seen.add(k)
    while (todo.length) {
      const at = todo.pop()!
      for (const e of visible.get(at)!) {
        const [r, c] = next(at, e)
        const there = `${r}${c}`
        if (visible.get(there)?.has(OPPOSITE[e]) && !seen.has(there)) { seen.add(there); todo.push(there) }
      }
    }
  }
  return { overlaps, branches, blocked, loose, pieces }
}

/** The counts for the solution order's top `count` layers in the given poses. */
export function stackCounts(p: LayerStackPuzzle, poses: Record<string, LayerPose>, count: number): Record<StackCheckId, number> {
  return stackPicture(posedLayers(p, poses, count), p.size)
}

/** The lines a stack shows (layers top first): lines from every layer show until a block hides the rest, as in stackPicture. */
export function stackLines(layers: Record<string, Cell>[], n: number): Record<string, string> {
  const out: Record<string, string> = {}
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const k = `${r}${c}`
    let edges = ''
    for (const layer of layers) {
      const v = layer[k]
      if (v === 'X') break
      if (v) edges += v
    }
    if (edges) out[k] = sides(edges)
  }
  return out
}

const posedLayers = (p: LayerStackPuzzle, poses: Record<string, LayerPose>, count: number, order = p.solution.order) =>
  order.slice(0, count).map(id => poseCells(p.layers.find(l => l.id === id)!.cells, poses[id] ?? { turn: 0, flip: false }, p.size))

/** The lines the light makes when the stack is solved: every visible line of the solution, one closed loop. */
const solvedLoop = (p: LayerStackPuzzle) => stackLines(posedLayers(p, p.solution.poses, p.solution.order.length), p.size)

const sameCells = (a: Record<string, Cell>, b: Record<string, Cell>) =>
  Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([k, v]) => b[k] === v)

/**
 * The loop the Compass draws as a dotted guide, turned and flipped the way the top layer now sits, so it lines up with
 * whatever the player has done to the whole stack. Null while the top layer's pose matches no turn of the solution.
 */
export function stackTarget(p: LayerStackPuzzle, topPose: LayerPose): Record<string, string> | null {
  const top = p.solution.order[0]
  const cells = p.layers.find(l => l.id === top)!.cells
  const solved = poseCells(cells, p.solution.poses[top], p.size)
  const now = poseCells(cells, topPose, p.size)
  for (let turn = 0; turn < 4; turn++) for (const flip of [false, true]) {
    if (sameCells(poseCells(solved, { turn, flip }, p.size), now)) return poseCells(solvedLoop(p), { turn, flip }, p.size)
  }
  return null
}

/**
 * Squares that do not match the dotted loop. With the top `count` layers short of the full stack, a square is off when
 * it shows a line the loop does not have (the missing parts belong to the layers still to come); with the full stack,
 * when its lines differ from the loop in any way. A square with two blocks on it is off as well.
 */
export function stackMisses(p: LayerStackPuzzle, poses: Record<string, LayerPose>, count: number, order = p.solution.order): string[] {
  const loop = stackTarget(p, poses[p.solution.order[0]] ?? { turn: 0, flip: false })
  if (!loop) return []
  const layers = posedLayers(p, poses, count, order)
  const shown = stackLines(layers, p.size)
  const full = count >= p.solution.order.length
  const keys = full ? new Set([...Object.keys(shown), ...Object.keys(loop)]) : new Set(Object.keys(shown))
  const off = [...keys].filter(k => full ? shown[k] !== loop[k] : [...shown[k]].some(e => !loop[k]?.includes(e)))
  // Two blocks on one square are wrong too, even where no line should be
  const stacked = Object.keys(Object.assign({}, ...layers)).filter(k => layers.filter(l => l[k] === 'X').length > 1)
  return [...new Set([...off, ...stacked])].sort()
}

/** The checks on each step: the top two layers need the first three; the full stack needs all five. */
export const stackChecks = (pair: boolean): StackCheckId[] => pair ? ['overlaps', 'branches', 'blocked'] : ['overlaps', 'branches', 'blocked', 'loose', 'pieces']
/** A check fails with this many problems (one loop is one piece, so "pieces" counts only when there is more than one). */
export const stackProblems = (id: StackCheckId, counts: Record<StackCheckId, number>) => id === 'pieces' ? (counts.pieces > 1 ? counts.pieces : 0) : counts[id]
export const stackPasses = (counts: Record<StackCheckId, number>, pair: boolean) =>
  stackChecks(pair).every(id => stackProblems(id, counts) === 0) && (pair || counts.pieces === 1)
