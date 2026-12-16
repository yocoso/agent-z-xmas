/**
 * Chapter 10 puzzle rules (the solar storm): drafts, Check results and what each widget shows. Pure functions; the
 * reducer in game.ts calls them. The 10.8 night reads what the earlier puzzles left in the save (see `crisisFacts`).
 */
import type {
  Chapter, CoveragePuzzle, CrisisFact, CrisisPuzzle, ForecastPuzzle, OverridePuzzle, PowerGridPuzzle, SchedulePuzzle, TilingPuzzle, ViewsPuzzle,
} from '../contracts/chapter'
import type { Drafts, PuzzleContext } from '../contracts/view'
import type { Save } from './save'

export type StormPuzzle = ForecastPuzzle | PowerGridPuzzle | TilingPuzzle | SchedulePuzzle | CoveragePuzzle | ViewsPuzzle | OverridePuzzle | CrisisPuzzle
export const STORM_TYPES = ['forecast', 'power-grid', 'tiling', 'schedule', 'coverage', 'views', 'override', 'crisis'] as const
export const isStorm = (p: { type: string }): p is StormPuzzle => (STORM_TYPES as readonly string[]).includes(p.type)
type Result = { ok: true } | { ok: false; reason?: string }
const fail = (reason: string): Result => ({ ok: false, reason })

export function stormDraft(p: StormPuzzle): unknown {
  switch (p.type) {
    case 'forecast': return { sort: Object.fromEntries(p.cards.map(c => [c.id, null])), picks: [], skip: [] } satisfies Drafts['forecast']
    case 'power-grid': return { missed: [], on: [], tried: null } satisfies Drafts['power-grid']
    case 'tiling': return {
      placed: Object.fromEntries(p.pieces.map(x => [x.id, p.given?.[x.id] ?? null])),
      turns: Object.fromEntries(p.pieces.map(x => [x.id, p.given?.[x.id]?.turn ?? 0])), pick: null,
    } satisfies Drafts['tiling']
    case 'schedule': return { starts: Object.fromEntries(p.tasks.map(t => [t.id, p.start[t.id] ?? null])), pick: null } satisfies Drafts['schedule']
    case 'coverage': return { sites: [] } satisfies Drafts['coverage']
    case 'views': return { heights: Array.from({ length: p.size }, () => Array(p.size).fill(0)) } satisfies Drafts['views']
    case 'override': return { code: '', settings: Object.fromEntries(p.rules.map(r => [r.id, r.start])), ran: null, at: 0 } satisfies Drafts['override']
    case 'crisis': return { round: -1, picks: {}, fixed: [], answer: '' } satisfies Drafts['crisis']
  }
}

// ---------- 10.1
export function forecastOutcome(p: ForecastPuzzle, picks: string[]) {
  const chosen = p.actions.filter(a => picks.includes(a.id))
  const missing = p.solution.need.filter(id => !picks.includes(id)).map(id => p.missing[id])
  const checks = p.solution.need.map(id => ({ id, ok: picks.includes(id), text: picks.includes(id) ? p.ready[id] : p.missing[id] }))
  return { weak: chosen.map(a => a.weak), strong: [...chosen.map(a => a.strong), ...missing], ready: missing.length === 0, checks }
}
/** 10.1 'sort': the cards already right, in card order, and the card to sort now. */
export function forecastSorting(p: ForecastPuzzle, sort: Record<string, string | null>) {
  const right = p.cards.filter(c => sort[c.id] === p.solution.bucketOf[c.id]).map(c => c.id)
  const current = p.cards.find(c => !right.includes(c.id))?.id ?? null
  return { current, right, tried: current ? sort[current] ?? null : null }
}

/** 10.1 'prepare': is this action answered right? Needed ones are done, costly and irreversible ones wait, the rest either way. */
function decidedRight(p: ForecastPuzzle, id: string, picks: string[], skip: string[]) {
  const done = picks.includes(id) && !skip.includes(id), wait = skip.includes(id) && !picks.includes(id)
  if (p.solution.need.includes(id)) return done
  if (p.solution.costly.includes(id) || p.solution.irreversible.includes(id)) return wait
  return done || wait
}
/** 10.1 'prepare': the actions already answered right, in order, the one to decide now, and a wrong answer on it. */
export function forecastDeciding(p: ForecastPuzzle, picks: string[], skip: string[]) {
  const done = p.actions.filter(a => decidedRight(p, a.id, picks, skip)).map(a => a.id)
  const current = p.actions.find(a => !done.includes(a.id))?.id ?? null
  const tried = !current ? null : picks.includes(current) ? 'do' as const : skip.includes(current) ? 'skip' as const : null
  return { current, done, tried }
}

// ---------- 10.2
/** 10.2 'share': which part of the sharing the child is on, from the places switched on. */
/** 10.2 'share': the step on screen. It only moves on when the player taps Next (see `gridNext`). */
export const gridShown = (d: Drafts['power-grid']) => d.shown ?? 'must'
/** 10.2 'share': the step the places switched on have reached, if it is past the one on screen. */
export function gridNext(p: PowerGridPuzzle, d: Drafts['power-grid']): 'needs' | 'spare' | null {
  const order = ['must', 'needs', 'spare'], reached = gridStep(p, d.on)
  return order.indexOf(reached) > order.indexOf(gridShown(d)) ? reached as 'needs' | 'spare' : null
}
export function gridStep(p: PowerGridPuzzle, on: string[]): 'must' | 'needs' | 'spare' {
  if (p.places.some(x => x.kind && !on.includes(x.id))) return 'must'
  return gridUse(p, on).unmet.length ? 'needs' : 'spare'
}
/** 10.2 'share': what one tap on a place does. A tap the step does not allow changes nothing and says why. */
export function gridTap(p: PowerGridPuzzle, d: Drafts['power-grid'], id: string): { draft: Drafts['power-grid']; say: string[] } {
  const place = p.places.find(x => x.id === id)
  if (!place) return { draft: d, say: [] }
  const step = gridShown(d)
  const turningOn = !d.on.includes(id)
  const no = (why: string) => ({ draft: { ...d, tried: id }, say: [why] })
  if (!turningOn) {
    // In 'must' and 'needs' everything on has to stay on; in 'spare' only the extras can go off
    if (step !== 'spare' || p.solution.must.includes(id)) return no('keep')
    return { draft: { ...d, on: d.on.filter(x => x !== id), tried: null }, say: [] }
  }
  if (step === 'must' && !place.kind) return no('not-must')
  if (step === 'needs' && !gridUse(p, d.on).unmet.some(u => p.places.find(x => x.id === u)!.needs === id)) return no('not-needed')
  if (step === 'spare' && place.units > gridUse(p, d.on).spare) return no('full')
  const on = p.places.filter(x => x.id === id || d.on.includes(x.id)).map(x => x.id)
  // A finished step waits for Next; its new step is explained then
  return { draft: { ...d, on, tried: null }, say: [`on:${id}`] }
}
export function gridUse(p: PowerGridPuzzle, on: string[]) {
  const used = p.places.filter(x => on.includes(x.id)).reduce((n, x) => n + x.units, 0)
  const unmet = p.places.filter(x => on.includes(x.id) && x.needs && !on.includes(x.needs)).map(x => x.id)
  return { used, spare: p.total - used, unmet }
}

// ---------- 10.3
/** A shape turned clockwise `turn` times, moved so its top-left corner is 0,0, cells sorted by row then column. */
export function turnShape(cells: [number, number][], turn: number): [number, number][] {
  let cs = cells.map(([r, c]) => [r, c] as [number, number])
  for (let i = 0; i < ((turn % 4) + 4) % 4; i++) cs = cs.map(([r, c]) => [c, -r])
  const r0 = Math.min(...cs.map(x => x[0])), c0 = Math.min(...cs.map(x => x[1]))
  return cs.map(([r, c]) => [r - r0, c - c0] as [number, number]).sort((a, b) => a[0] - b[0] || a[1] - b[1])
}
/** The squares a placed piece covers: its first cell (top row, leftmost) sits on r, c. */
export function pieceSquares(cells: [number, number][], at: { r: number; c: number; turn: number }): [number, number][] {
  const shape = turnShape(cells, at.turn)
  const [ar, ac] = shape[0]
  return shape.map(([r, c]) => [at.r + r - ar, at.c + c - ac])
}
/** Every square of the plate is on the board (it may still cover the vent or another plate: shown red until moved). */
export function tileOnBoard(p: TilingPuzzle, cells: [number, number][], at: { r: number; c: number; turn: number }): boolean {
  return pieceSquares(cells, at).every(([r, c]) => r >= 0 && c >= 0 && r < p.size && c < p.size)
}
/** A plate turned where it lies: same first square, one more quarter turn, pushed back onto the board if it sticks out. */
export function turnInPlace(p: Pick<TilingPuzzle, 'size'>, cells: [number, number][], at: { r: number; c: number; turn: number }) {
  const next = { ...at, turn: (at.turn + 1) % 4 }
  const sq = pieceSquares(cells, next)
  const push = (lo: number, hi: number) => (lo < 0 ? -lo : hi > p.size - 1 ? p.size - 1 - hi : 0)
  const dr = push(Math.min(...sq.map(x => x[0])), Math.max(...sq.map(x => x[0])))
  const dc = push(Math.min(...sq.map(x => x[1])), Math.max(...sq.map(x => x[1])))
  return { r: next.r + dr, c: next.c + dc, turn: next.turn }
}
export function tileCover(p: TilingPuzzle, placed: Drafts['tiling']['placed']) {
  const cells: Record<string, string[]> = {}
  for (const piece of p.pieces) {
    const at = placed[piece.id]
    if (at) for (const [r, c] of pieceSquares(piece.cells, at)) (cells[`${r}${c}`] ??= []).push(piece.id)
  }
  const overlap = Object.keys(cells).filter(k => cells[k].length > 1)
  const vent = `${p.vent[0]}${p.vent[1]}`
  const open = p.size * p.size - 1 - Object.keys(cells).filter(k => k !== vent).length
  // Plates that cannot stay like this: on another plate or on the vent
  const clash = p.pieces.filter(x => overlap.some(k => cells[k].includes(x.id)) || cells[vent]?.includes(x.id)).map(x => x.id)
  return { cells, overlap, open, clash }
}

// ---------- 10.4
/** 10.4: the jobs on one crew's row, earliest start first. */
export function laneOrder(p: SchedulePuzzle, starts: Record<string, number | null>, crew: string): string[] {
  return p.tasks.filter(t => t.crew === crew && starts[t.id] != null).sort((a, b) => starts[a.id]! - starts[b.id]!).map(t => t.id)
}
/**
 * 10.4: one crew's row with its jobs back to back from `p.from`, in the given order. That crew's jobs not in `order`
 * go off the plan (null); the other crew is unchanged. A row may run past `p.to`; those jobs are then 'late'.
 */
export function packLane(p: SchedulePuzzle, starts: Record<string, number | null>, crew: string, order: string[]): Record<string, number | null> {
  const out = { ...starts }
  for (const t of p.tasks) if (t.crew === crew) out[t.id] = null
  let at = p.from
  for (const id of order) {
    const t = p.tasks.find(x => x.id === id)
    if (!t || t.crew !== crew) continue
    out[id] = at
    at += t.hours
  }
  return out
}

export function jobProblems(p: SchedulePuzzle, starts: Record<string, number | null>): Record<string, 'clash' | 'order' | 'late' | null> {
  const out: Record<string, 'clash' | 'order' | 'late' | null> = {}
  const end = (id: string) => (starts[id] ?? 0) + p.tasks.find(t => t.id === id)!.hours
  for (const t of p.tasks) {
    const s = starts[t.id]
    if (s == null) { out[t.id] = null; continue }
    const clash = p.tasks.some(o => o.id !== t.id && o.crew === t.crew && starts[o.id] != null && starts[o.id]! < s + t.hours && s < starts[o.id]! + o.hours)
    const order = Boolean(t.after) && (starts[t.after!] == null || end(t.after!) > s)
    const late = s + t.hours > Math.min(t.by, p.to)
    out[t.id] = clash ? 'clash' : order ? 'order' : late ? 'late' : null
  }
  return out
}

// ---------- 10.5
export function reaches(p: CoveragePuzzle, spot: string): string[] {
  const s = p.spots.find(x => x.id === spot)!
  return p.places.filter(f => (f.x - s.x) ** 2 + (f.y - s.y) ** 2 <= p.radius ** 2).map(f => f.id)
}
export function coverCounts(p: CoveragePuzzle, sites: string[]): Record<string, number> {
  const counts = Object.fromEntries(p.places.map(f => [f.id, 0]))
  for (const s of sites) for (const f of reaches(p, s)) counts[f]++
  return counts
}

// ---------- 10.6
export function viewsOf(heights: number[][]) {
  const n = heights.length
  return {
    top: heights.map(row => row.map(h => (h > 0 ? 1 : 0))),
    front: Array.from({ length: n }, (_, c) => Math.max(...heights.map(row => row[c]))),
    side: heights.map(row => Math.max(...row)),
    blocks: heights.flat().reduce((a, b) => a + b, 0),
  }
}

// ---------- 10.7
/** The shown rule (draft `at`), its test and whether its setting now has been tested and passed. */
export function overrideStep(p: OverridePuzzle, d: Drafts['override']) {
  const at = Math.max(0, Math.min(d.at ?? 0, p.rules.length - 1)), rule = p.rules[at]
  const test = p.tests.find(t => t.rule === rule.id)!
  const tested = d.ran?.[rule.id] === d.settings[rule.id]
  return { at, rule, test, tested, passed: tested && test.outcomes[d.settings[rule.id]]?.[0] === true, last: at === p.rules.length - 1 }
}
export function runTests(p: OverridePuzzle, settings: Record<string, string>) {
  return p.tests.map(t => {
    const [ok, text] = t.outcomes[settings[t.rule]] ?? [false, '']
    return { id: t.id, label: t.label, ok, text }
  })
}

// ---------- 10.8
/**
 * What the earlier puzzles left for the night: the power left over (the power-grid puzzle's draft), the radio boxes
 * (the coverage puzzle's draft), the actions picked (choices `<forecast id>:prep`) and the rule on asking for more
 * control (flag `rule:more:never`). A puzzle skipped by a parent leaves no draft: it counts as done the plain way.
 */
export function crisisFacts(s: Save, earlier: { grid?: PowerGridPuzzle; radios?: CoveragePuzzle; forecast?: ForecastPuzzle } = {}): Record<CrisisFact, boolean> {
  const grid = earlier.grid && s.drafts[earlier.grid.id] as Drafts['power-grid'] | undefined
  const radios = earlier.radios && s.drafts[earlier.radios.id] as Drafts['coverage'] | undefined
  const prep = earlier.forecast ? s.choices[`${earlier.forecast.id}:prep`] : undefined
  const spare = grid && earlier.grid ? gridUse(earlier.grid, grid.on).spare > 0 : true
  const never = s.flags.includes('rule:more:never')
  return {
    spare, noSpare: !spare,
    spareBox: Boolean(radios && earlier.radios && radios.sites.length > 0 && radios.sites.length < earlier.radios.devices),
    satsSafe: Boolean(prep?.split(',').includes('sats')),
    canAsk: !never, cannotAsk: never,
  }
}
export type Earlier = Parameters<typeof crisisFacts>[1]
/** The chapter's puzzles the night reads from. */
export function earlierOf(ch: Chapter): NonNullable<Earlier> {
  return {
    grid: ch.puzzles.find((x): x is PowerGridPuzzle => x.type === 'power-grid'),
    radios: ch.puzzles.find((x): x is CoveragePuzzle => x.type === 'coverage'),
    forecast: ch.puzzles.find((x): x is ForecastPuzzle => x.type === 'forecast'),
  }
}
export function crisisOptions(p: CrisisPuzzle, s: Save, round: number, earlier: Earlier) {
  const facts = crisisFacts(s, earlier)
  return (p.rounds[round]?.options ?? []).filter(o => !o.when || facts[o.when])
}
/** Problems still open: "<round>:<problem>" for each pick that caused one and is not fixed. */
export function openProblems(p: CrisisPuzzle, d: Drafts['crisis']): string[] {
  return p.rounds.flatMap(r => {
    const o = r.options.find(x => x.id === d.picks[r.id])
    return o?.problem ? [`${r.id}:${o.problem}`] : []
  }).filter(k => !d.fixed.includes(k))
}
export function crisisBoard(s: Save, p: CrisisPuzzle, d: Drafts['crisis'], earlier: Earlier): { label: string; value: string }[] {
  const f = crisisFacts(s, earlier)
  const boxes = earlier?.radios?.devices ?? 0
  const extras = (s.choices['10.4:extras'] ?? '').split(',').filter(Boolean)
  const kinds = [...new Set(openProblems(p, d).map(k => k.split(':')[1]))]
  return [
    { label: 'Spare power', value: f.spare ? '1 unit' : 'None (the street lights can be switched off)' },
    { label: 'Radio boxes', value: f.spareBox ? `${boxes - 1} placed, 1 spare` : `All ${boxes} placed` },
    { label: 'Satellites', value: f.satsSafe ? 'Safe mode during the storm' : 'Normal' },
    { label: 'Compass shield', value: 'Fitted' },
    { label: 'Spare antenna stand', value: 'Ready' },
    { label: 'Extra jobs done', value: extras.length ? `${extras.length}` : 'None' },
    { label: 'NAVIGATOR', value: f.cannotAsk ? 'Follows your rules; never asks for more control' : 'Follows your rules; asks before bigger steps' },
    { label: 'Problems', value: kinds.length ? kinds.map(k => p.problems[k]).join('; ') : 'None' },
  ]
}

// ---------- shared
export function stormCanSubmit(p: StormPuzzle, draft: unknown, stage: string | undefined): boolean {
  switch (p.type) {
    case 'forecast': {
      const d = draft as Drafts['forecast']
      // Each card is answered when it goes in a box; Continue moves on once all are right
      return stage === 'sort' ? forecastSorting(p, d.sort).current === null : forecastDeciding(p, d.picks, d.skip).current === null
    }
    case 'power-grid': {
      const d = draft as Drafts['power-grid']
      // Each place is answered when it is tapped; the button waits for the end of the step
      return stage === 'spot' ? p.solution.missed.every(id => d.missed.includes(id)) : stage === 'done' || (gridShown(d) === 'spare' && gridStep(p, d.on) === 'spare')
    }
    case 'tiling': return Object.entries((draft as Drafts['tiling']).placed).some(([id, at]) => at && !p.given?.[id])
    case 'schedule': return true
    case 'coverage': return (draft as Drafts['coverage']).sites.length > 0
    case 'views': return (draft as Drafts['views']).heights.flat().some(h => h > 0)
    case 'override': return stage === 'code' ? (draft as Drafts['override']).code.length === p.code.length : ((draft as Drafts['override']).at ?? 0) >= 0
    case 'crisis': {
      const d = draft as Drafts['crisis']
      // The answer waits for the morning (06:00), after the player leaves 05:00
      if (stage === 'debrief') return d.dawn === true
      const last = p.rounds.at(-1)!
      return d.round === p.rounds.length - 1 && Boolean(d.picks[last.id])
    }
  }
}

export function stormCheck(p: StormPuzzle, draft: unknown, stage: string | undefined): Result {
  switch (p.type) {
    case 'forecast': {
      const d = draft as Drafts['forecast']
      if (stage === 'sort') return p.cards.every(c => d.sort[c.id] === p.solution.bucketOf[c.id]) ? { ok: true } : fail('sort')
      if (d.picks.some(id => p.solution.irreversible.includes(id))) return fail('irreversible')
      if (d.picks.some(id => p.solution.costly.includes(id))) return fail('costly')
      return p.solution.need.every(id => d.picks.includes(id)) ? { ok: true } : fail('missing')
    }
    case 'power-grid': {
      const d = draft as Drafts['power-grid']
      if (stage === 'spot') {
        if (d.missed.some(id => !p.solution.missed.includes(id))) return fail('spot-extra')
        return p.solution.missed.every(id => d.missed.includes(id)) ? { ok: true } : fail('spot-more')
      }
      const use = gridUse(p, d.on)
      if (use.spare < 0) return fail('over')
      if (p.solution.must.some(id => !d.on.includes(id))) return fail('must')
      return use.unmet.length ? fail('needs') : { ok: true }
    }
    case 'tiling': {
      const d = draft as Drafts['tiling']
      const cover = tileCover(p, d.placed)
      if (cover.overlap.length) return fail('overlap')
      if (cover.cells[`${p.vent[0]}${p.vent[1]}`]) return fail('vent')
      return cover.open === 0 && Object.values(d.placed).every(Boolean) ? { ok: true } : fail('gaps')
    }
    case 'schedule': {
      const d = draft as Drafts['schedule']
      if (p.solution.must.some(id => d.starts[id] == null)) return fail('missing')
      const probs = Object.values(jobProblems(p, d.starts))
      for (const r of ['clash', 'order', 'late'] as const) if (probs.includes(r)) return fail(r)
      return { ok: true }
    }
    case 'coverage': {
      const d = draft as Drafts['coverage']
      if (d.sites.length > p.devices) return fail('too-many')
      const counts = coverCounts(p, d.sites)
      if (p.places.some(f => counts[f.id] === 0)) return fail('uncovered')
      return p.places.every(f => counts[f.id] >= f.need) ? { ok: true } : fail('double')
    }
    case 'views': {
      const v = viewsOf((draft as Drafts['views']).heights)
      if (JSON.stringify(v.top) !== JSON.stringify(p.target.top)) return fail('top')
      if (JSON.stringify(v.front) !== JSON.stringify(p.target.front)) return fail('front')
      return JSON.stringify(v.side) === JSON.stringify(p.target.side) ? { ok: true } : fail('side')
    }
    case 'override': {
      const d = draft as Drafts['override']
      if (stage === 'code') return d.code === p.solution.code ? { ok: true } : fail('code')
      return runTests(p, d.settings).every(t => t.ok) ? { ok: true } : fail('test')
    }
    case 'crisis': {
      if (stage === 'debrief') return { ok: true }
      return openProblems(p, draft as Drafts['crisis']).length ? fail('problems') : { ok: true }
    }
  }
}

/** What each widget shows (filled into the puzzle context by view.ts). */
export function stormContext(p: StormPuzzle, s: Save, draft: unknown, stage: string | undefined, earlier: Earlier): Partial<PuzzleContext> {
  switch (p.type) {
    case 'forecast': {
      const d = draft as Drafts['forecast']
      return stage === 'sort' ? { step: 'sort', sorting: forecastSorting(p, d.sort) }
        : { step: 'prepare', forecast: forecastOutcome(p, d.picks), deciding: forecastDeciding(p, d.picks, d.skip) }
    }
    case 'power-grid': {
      const d = draft as Drafts['power-grid']
      return { grid: gridUse(p, d.on), step: stage === 'spot' ? 'spot' : stage === 'done' ? 'spare' : gridShown(d), ...(stage === 'share' && gridNext(p, d) ? { stepDone: true } : {}) }
    }
    case 'tiling': return { tiles: tileCover(p, (draft as Drafts['tiling']).placed) }
    case 'schedule': return { jobs: jobProblems(p, (draft as Drafts['schedule']).starts) }
    case 'coverage': return { cover: { counts: coverCounts(p, (draft as Drafts['coverage']).sites), reach: Object.fromEntries(p.spots.map(x => [x.id, reaches(p, x.id)])) } }
    case 'views': return { built: viewsOf((draft as Drafts['views']).heights) }
    case 'override': {
      const d = draft as Drafts['override']
      // Results for the rules tested so far, each with the option it was tested with
      return stage === 'code' ? {} : { tests: d.ran ? runTests(p, d.ran).filter(t => d.ran![p.tests.find(x => x.id === t.id)!.rule] !== undefined) : null }
    }
    case 'crisis': {
      const d = draft as Drafts['crisis']
      const r = p.rounds[d.round]
      return {
        crisis: {
          round: r ? { id: r.id, time: r.time, title: r.title, about: r.aboutIf?.find(x => crisisFacts(s, earlier)[x.when])?.text ?? r.about, options: crisisOptions(p, s, d.round, earlier).map(o => ({ id: o.id, label: o.label })) } : null,
          index: d.round, total: p.rounds.length, picked: r ? d.picks[r.id] ?? null : null,
          open: [...new Set(openProblems(p, d).map(k => k.split(':')[1]))], board: crisisBoard(s, p, d, earlier), last: d.round === p.rounds.length - 1,
        },
      }
    }
  }
}

/** 10.1 'prepare': what the widget asked for the current action: Do it now, Not now, or nothing. */
function forecastChoice(w: Drafts['forecast'], current: string): 'do' | 'skip' | null {
  const picks = w.picks ?? [], skip = w.skip ?? []
  return picks.includes(current) && !skip.includes(current) ? 'do' : skip.includes(current) && !picks.includes(current) ? 'skip' : null
}
/** 10.2: the one place a tap added to or removed from a list. */
function tappedPlace(before: string[], after: string[]) {
  return after.find(x => !before.includes(x)) ?? before.find(x => !after.includes(x)) ?? null
}

/**
 * What NOVA answers to one move of the widget (event names after `p.<id>.`), worked out from the draft before the
 * move, the widget's request and the guarded result. A wrong move changes nothing, so it is read from the request:
 * the same wrong tap again gets the same line again.
 */
export function stormSays(p: StormPuzzle, old: unknown, asked: unknown, kept: unknown, stage: string | undefined): string[] {
  if (p.type === 'forecast' && stage === 'sort') {
    const d = old as Drafts['forecast'], w = asked as Drafts['forecast']
    const { current } = forecastSorting(p, d.sort)
    const bucket = current ? w.sort?.[current] : null
    if (!current || !bucket || !p.buckets.some(b => b.id === bucket)) return []
    const right = bucket === p.solution.bucketOf[current]
    const allDone = right && forecastSorting(p, (kept as Drafts['forecast']).sort).current === null
    return [`card:${current}:${right ? 'right' : 'wrong'}`, ...(allDone ? ['all-sorted'] : [])]
  }
  if (p.type === 'forecast' && stage === 'prepare') {
    const d = old as Drafts['forecast'], w = asked as Drafts['forecast'], k = kept as Drafts['forecast']
    const { current } = forecastDeciding(p, d.picks, d.skip ?? [])
    if (!current || !forecastChoice(w, current)) return []
    const right = decidedRight(p, current, k.picks, k.skip)
    const allDone = right && forecastDeciding(p, k.picks, k.skip).current === null
    return [`act:${current}:${right ? 'right' : 'wrong'}`, ...(allDone ? ['all-decided'] : [])]
  }
  if (p.type === 'power-grid' && stage === 'spot') {
    const d = old as Drafts['power-grid'], w = asked as Drafts['power-grid'], k = kept as Drafts['power-grid']
    const id = tappedPlace(d.missed, w.missed ?? [])
    if (!id || d.missed.includes(id)) return []
    if (!p.solution.missed.includes(id)) return ['spot-in-plan']
    return [`spot:${id}`, ...(p.solution.missed.every(x => k.missed.includes(x)) ? ['all-spotted'] : [])]
  }
  if (p.type === 'power-grid' && stage === 'share') {
    const d = old as Drafts['power-grid'], w = asked as Drafts['power-grid']
    const id = tappedPlace(d.on, w.on ?? [])
    return id ? gridTap(p, d, id).say : []
  }
  return []
}

/** The widget's draft, checked before it is saved: only moves the puzzle allows on this step. */
export function stormDraftGuard(p: StormPuzzle, old: unknown, next: unknown, stage: string | undefined): unknown {
  switch (p.type) {
    case 'forecast': {
      const d = old as Drafts['forecast'], w = next as Drafts['forecast']
      if (stage === 'sort') {
        // Right cards stay put; only the current card can be moved
        const { current } = forecastSorting(p, d.sort)
        const pick = current && p.buckets.some(b => b.id === w.sort[current]) ? w.sort[current] : null
        return { ...d, sort: Object.fromEntries(p.cards.map(c => [c.id, c.id === current ? pick : d.sort[c.id]])) }
      }
      // Answered actions stay put; only the current one can be decided
      const { current } = forecastDeciding(p, d.picks, d.skip ?? [])
      if (!current) return d
      const choice = forecastChoice(w, current)
      if (!choice) return d
      const keep = (ids: string[], add: boolean) => p.actions.filter(a => a.id === current ? add : ids.includes(a.id)).map(a => a.id)
      return { ...d, picks: keep(d.picks, choice === 'do'), skip: keep(d.skip ?? [], choice === 'skip') }
    }
    case 'power-grid': {
      const d = old as Drafts['power-grid'], w = next as Drafts['power-grid']
      const id = tappedPlace(d[stage === 'spot' ? 'missed' : 'on'], w[stage === 'spot' ? 'missed' : 'on'])
      if (!id || stage === 'done') return d
      if (stage === 'spot') {
        // A place the plan missed is marked and stays marked; a place in the plan is shown as a wrong tap
        if (d.missed.includes(id)) return d
        return p.solution.missed.includes(id)
          ? { ...d, missed: p.places.filter(x => x.id === id || d.missed.includes(x.id)).map(x => x.id), tried: null }
          : { ...d, tried: id }
      }
      return gridTap(p, d, id).draft
    }
    case 'tiling': {
      const w = next as Drafts['tiling']
      const placed = Object.fromEntries(p.pieces.map(x => {
        const at = p.given?.[x.id] ?? w.placed[x.id]
        return [x.id, at && tileOnBoard(p, x.cells, at) ? { r: at.r, c: at.c, turn: ((at.turn % 4) + 4) % 4 } : null]
      }))
      const turns = Object.fromEntries(p.pieces.map(x => [x.id, p.given?.[x.id]?.turn ?? (((w.turns[x.id] ?? 0) % 4) + 4) % 4]))
      // Given pieces stay where they are, so they cannot be picked up either
      return { placed, turns, pick: p.pieces.some(x => x.id === w.pick && !p.given?.[x.id]) ? w.pick : null }
    }
    case 'schedule': {
      const w = next as Drafts['schedule']
      // A packed row may run past p.to (those jobs are 'late'), but never further than all of that crew's jobs end to end
      const rowEnd = (crew: string) => p.from + p.tasks.filter(t => t.crew === crew).reduce((n, t) => n + t.hours, 0)
      const starts = Object.fromEntries(p.tasks.map(t => {
        const h = w.starts[t.id]
        return [t.id, h != null && Number.isInteger(h) && h >= p.from && h + t.hours <= Math.max(p.to, rowEnd(t.crew)) ? h : null]
      }))
      return { starts, pick: p.tasks.some(t => t.id === w.pick) ? w.pick : null }
    }
    case 'coverage': {
      const w = next as Drafts['coverage']
      return { sites: p.spots.filter(x => !x.flooded && w.sites.includes(x.id)).map(x => x.id) }
    }
    case 'views': {
      const w = next as Drafts['views']
      return { heights: Array.from({ length: p.size }, (_, r) => Array.from({ length: p.size }, (_, c) => Math.max(0, Math.min(p.max, Math.round(w.heights[r]?.[c] ?? 0))))) }
    }
    case 'override': {
      const d = old as Drafts['override'], w = next as Drafts['override']
      if (stage === 'code') return { ...d, code: w.code.replace(/\D/g, '').slice(0, p.code.length) }
      // Only the rule on screen can change; rules already passed stay as they were tested
      const shown = p.rules[d.at ?? 0]?.id
      return { ...d, settings: Object.fromEntries(p.rules.map(r => [r.id, r.id === shown && r.options.some(o => o.id === w.settings[r.id]) ? w.settings[r.id] : d.settings[r.id]])) }
    }
    case 'crisis': {
      // Only the debrief answer is the widget's; rounds, picks and fixes change through events
      const d = old as Drafts['crisis'], w = next as Drafts['crisis']
      return stage === 'debrief' ? { ...d, answer: String(w.answer ?? '').slice(0, 500) } : d
    }
  }
}
