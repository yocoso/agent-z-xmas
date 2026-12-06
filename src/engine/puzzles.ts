/**
 * Puzzle rules: empty drafts, whether a draft is complete enough to submit, and answer checks.
 * Pure functions; no story text here.
 */
import type {
  DialLockPuzzle, EvidenceFilterPuzzle, GridCipherPuzzle, LookupFillPuzzle, PinPuzzle, Puzzle,
  RoutePuzzle, SequencePuzzle, SortPuzzle, TunerPuzzle,
} from '../contracts/chapter'
import type { Drafts } from '../contracts/view'

export function emptyDraft(p: Puzzle): unknown {
  switch (p.type) {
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

export function routeVisitsInOrder(p: RoutePuzzle, walk: string[]): boolean {
  let k = 0
  for (const stop of walk) if (stop === p.requiredOrder[k]) k++
  return k === p.requiredOrder.length
}

const same = (a: number, b: number) => Math.abs(a - b) < 0.05
const letter = (cell: string) => cell.split('/')

/** Can the submit button be pressed? */
export function canSubmit(p: Puzzle, draft: unknown, stage?: string): boolean {
  switch (p.type) {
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
export type Check = { ok: true } | { ok: false; reason?: string }

export function check(p: Puzzle, draft: unknown, stage?: string): Check {
  switch (p.type) {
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
      if (q.energy - cost < q.minimumRemaining) return { ok: false, reason: 'exit-short' }
      return { ok: true }
    }
    case 'sequence':
      return { ok: (draft as Drafts['sequence']).join() === (p as SequencePuzzle).solution.order.join() }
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
