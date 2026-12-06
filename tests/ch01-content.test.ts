import { describe, expect, it } from 'vitest'
import raw from '../content/ch01/chapter.json'
import type {
  Chapter, Condition, DialLockPuzzle, EvidenceFilterPuzzle, GridCipherPuzzle, LookupFillPuzzle,
  PinPuzzle, Puzzle, RoutePuzzle, SequencePuzzle, SortPuzzle, TunerPuzzle,
} from '../src/contracts/chapter'

const ch = raw as unknown as Chapter
const puzzle = <T extends Puzzle>(id: string) => ch.puzzles.find(p => p.id === id) as T
const ids = (xs: { id: string }[]) => xs.map(x => x.id)

function conditionRefs(c: Condition | undefined, out: { puzzles: string[]; evidence: string[]; items: string[] }) {
  if (!c) return out
  if ('solved' in c) out.puzzles.push(c.solved)
  if ('notSolved' in c) out.puzzles.push(c.notSolved)
  if ('hasEvidence' in c) out.evidence.push(c.hasEvidence)
  if ('hasItem' in c) out.items.push(c.hasItem)
  if ('lacksItem' in c) out.items.push(c.lacksItem)
  if ('all' in c) c.all.forEach(x => conditionRefs(x, out))
  if ('any' in c) c.any.forEach(x => conditionRefs(x, out))
  return out
}

describe('chapter 1 content: references', () => {
  const puzzleIds = new Set(ids(ch.puzzles))
  const evidenceIds = new Set(ids(ch.evidence))
  const itemIds = new Set(ids(ch.items))
  const hotspots = ch.scenes.flatMap(s => s.hotspots)
  const hotspotIds = new Set(ids(hotspots))

  it('has unique ids', () => {
    for (const list of [ch.puzzles, ch.evidence, ch.items, ch.beats, hotspots, ch.beats.flatMap(b => b.lines)]) {
      expect(new Set(ids(list)).size).toBe(list.length)
    }
  })

  it('gives every puzzle three hints, an entry and an opening beat', () => {
    for (const p of ch.puzzles) {
      expect(p.hints).toHaveLength(3)
      if ('hotspot' in p.entry) expect(hotspotIds.has(p.entry.hotspot)).toBe(true)
      else expect(puzzleIds.has(p.entry.after)).toBe(true)
      expect(ch.beats.some(b => b.event === `puzzle.open:${p.id}`)).toBe(true)
      expect(ch.beats.some(b => b.event === `puzzle.solved:${p.id}`)).toBe(true)
    }
  })

  it('resolves every puzzle, evidence and item reference', () => {
    const refs = { puzzles: [] as string[], evidence: [] as string[], items: [] as string[] }
    const rewards = [
      ...ch.puzzles.map(p => p.reward),
      ...hotspots.flatMap(h => h.states.map(s => s.reward ?? {})),
    ]
    for (const r of rewards) {
      refs.evidence.push(...(r.evidence ?? []))
      refs.items.push(...(r.items ?? []))
    }
    for (const p of ch.puzzles) {
      conditionRefs(p.requires, refs)
      if (p.next !== 'scene') p.next.forEach(n => { refs.puzzles.push(n.puzzle); conditionRefs(n.when, refs) })
    }
    for (const h of hotspots) h.states.forEach(s => { conditionRefs(s.when, refs); if (s.puzzle) refs.puzzles.push(s.puzzle) })
    for (const b of ch.beats) conditionRefs(b.when, refs)
    refs.evidence.push(...puzzle<EvidenceFilterPuzzle>('1.3').solution.evidence.map(e => e.id))
    refs.items.push(puzzle<GridCipherPuzzle>('1.9').needsItem)

    expect(refs.puzzles.filter(x => !puzzleIds.has(x))).toEqual([])
    expect(refs.evidence.filter(x => !evidenceIds.has(x))).toEqual([])
    expect(refs.items.filter(x => !itemIds.has(x))).toEqual([])
  })

  it('keeps the last state of every hotspot unconditional', () => {
    for (const h of hotspots) expect(h.states.at(-1)?.when).toBeUndefined()
  })
})

describe('chapter 1 content: answers', () => {
  it('1.1 sorts every sentence into a real bucket', () => {
    const p = puzzle<SortPuzzle>('1.1')
    const buckets = new Set(ids(p.buckets))
    expect(Object.keys(p.solution.bucketOf).sort()).toEqual(ids(p.items).sort())
    expect(Object.values(p.solution.bucketOf).every(b => buckets.has(b))).toBe(true)
  })

  it('1.2 has exactly one code', () => {
    const p = puzzle<PinPuzzle>('1.2')
    const fits = (code: string) => p.attempts.every(a => {
      const exact = [...a.guess].filter((d, i) => code[i] === d).length
      const common = [...a.guess].filter(d => code.includes(d)).length
      return exact === a.exact && common - exact === a.misplaced
    })
    const codes = []
    for (let n = 0; n < 10 ** p.length; n++) {
      const c = String(n).padStart(p.length, '0')
      if (p.distinctDigits && new Set(c).size !== p.length) continue
      if (fits(c)) codes.push(c)
    }
    expect(codes).toEqual([p.solution.code])
  })

  it('1.3 leaves one folder, needs every clue, and NOVA\'s pick breaks the year clue', () => {
    const p = puzzle<EvidenceFilterPuzzle>('1.3')
    const clues = [
      (f: EvidenceFilterPuzzle['folders'][number]) => f.lead === 'Dr. Orion',
      (f: EvidenceFilterPuzzle['folders'][number]) => f.started === 2018,
      (f: EvidenceFilterPuzzle['folders'][number]) => f.updated === 2026,
    ]
    expect(p.folders.filter(f => clues.every(c => c(f))).map(f => f.id)).toEqual([p.solution.folder])
    clues.forEach((_, skip) => {
      expect(p.folders.filter(f => clues.every((c, i) => i === skip || c(f))).length).toBeGreaterThan(1)
    })
    const nova = p.folders.find(f => f.id === p.challenge.novaPick)!
    expect(clues[1](nova)).toBe(false)
    expect(ids(p.challenge.options)).toContain(p.solution.challengeOption)
  })

  it('1.4 accepts the example and has no other walk within the reserve', () => {
    const p = puzzle<RoutePuzzle>('1.4')
    const adj = new Map<string, [string, number][]>()
    for (const [a, b, w] of p.edges) {
      adj.set(a, [...(adj.get(a) ?? []), [b, w]])
      adj.set(b, [...(adj.get(b) ?? []), [a, w]])
    }
    const budget = p.energy - p.minimumRemaining
    const ordered = (walk: string[]) => {
      let k = 0
      for (const n of walk) if (n === p.requiredOrder[k]) k++
      return k === p.requiredOrder.length
    }
    const found: string[][] = []
    const go = (walk: string[], spent: number) => {
      const here = walk.at(-1)!
      if (here === p.finish) { if (ordered(walk)) found.push(walk); return }
      for (const [next, w] of adj.get(here) ?? []) if (spent + w <= budget) go([...walk, next], spent + w)
    }
    go([p.start], 0)
    expect(found).toEqual([p.solution.example])
  })

  it('1.5 has one chain where each piece ends with the next piece\'s first two words', () => {
    const p = puzzle<SequencePuzzle>('1.5')
    const text = new Map(p.pieces.map(x => [x.id, x.text.split(' ')]))
    const links = (a: string, b: string) => text.get(a)!.slice(-2).join(' ') === text.get(b)!.slice(0, 2).join(' ')
    const chains: string[][] = []
    const go = (chain: string[]) => {
      if (chain.length === p.pieces.length) { chains.push(chain); return }
      for (const x of p.pieces) if (!chain.includes(x.id) && links(chain.at(-1)!, x.id)) go([...chain, x.id])
    }
    p.pieces.filter(x => x.text.startsWith('IF ')).forEach(x => go([x.id]))
    expect(chains).toEqual([p.solution.order])
    expect(text.get(p.solution.order.at(-1)!)!.join(' ').endsWith('— O.')).toBe(true)
  })

  it('1.6 code follows the only joining order, and the watched code is the photo order', () => {
    const p = puzzle<DialLockPuzzle>('1.6')
    const badge: Record<string, string> = { Kim: '4', Orion: '6', Diaz: '9', Ruiz: '2' }
    const names = Object.keys(badge)
    const perms = (xs: string[]): string[][] => xs.length ? xs.flatMap(x => perms(xs.filter(y => y !== x)).map(r => [x, ...r])) : [[]]
    const orders = perms(names).filter(o =>
      o[0] === 'Orion' && o.indexOf('Kim') === o.indexOf('Diaz') + 1 && o.indexOf('Ruiz') < o.indexOf('Diaz'))
    expect(orders).toHaveLength(1)
    expect(orders[0].map(n => badge[n]).join('')).toBe(p.solution.code)
    expect(names.map(n => badge[n]).join('')).toBe(p.watchedCodes[0])
    const roster = ch.evidence.find(e => e.id === 'ev.roster')!.text
    expect(roster).toContain('Kim joined right after Diaz')
  })

  it('1.7 leaves one hopping signal and wraps to the answer', () => {
    const p = puzzle<TunerPuzzle>('1.7')
    const count = new Map<number, number>()
    p.log.forEach(e => count.set(e.frequency, (count.get(e.frequency) ?? 0) + 1))
    const hops = p.log.filter(e => count.get(e.frequency) === 1)
    const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3))
    const gaps = new Set(hops.slice(1).map((e, i) => minutes(e.time) - minutes(hops[i].time)))
    const steps = new Set(hops.slice(1).map((e, i) => Math.round((e.frequency - hops[i].frequency) * 10)))
    expect([...gaps]).toEqual([40])
    expect(steps.size).toBe(1)
    let next = Math.round(hops.at(-1)!.frequency * 10) + [...steps][0]
    if (next > p.max * 10) next = p.min * 10 + (next - p.max * 10)
    expect(next / 10).toBe(p.solution.frequency)
    expect(p.stations.map(s => s.frequency).sort()).toEqual([...count].filter(([, n]) => n > 1).map(([f]) => f).sort())
  })

  it('1.8 maps each beep group to exactly one number', () => {
    const p = puzzle<LookupFillPuzzle>('1.8')
    expect(new Set(p.table.map(r => r.pattern)).size).toBe(p.table.length)
    expect(p.groups.map(g => p.table.filter(r => r.pattern === g).map(r => r.value))).toEqual(p.solution.values.map(v => [v]))
    expect(p.table.length - new Set(p.solution.values).size).toBeGreaterThanOrEqual(4)
  })

  it('1.9 decodes the 1.8 numbers to the word', () => {
    const p = puzzle<GridCipherPuzzle>('1.9')
    expect(p.message.map(String)).toEqual(puzzle<LookupFillPuzzle>('1.8').solution.values)
    const word = p.message.map(n => p.grid[Math.floor(n / 10) - 1][(n % 10) - 1][0]).join('')
    expect(word).toBe(p.solution.word)
    expect(ids(p.followUp.options)).toContain(p.solution.followUp)
  })
})

describe('chapter 1 UI fixtures', async () => {
  const { default: views } = await import('../content/ch01/fixtures/views.json')
  const keys = ['chapterId', 'topBar', 'scene', 'puzzle', 'closeup', 'dialogue', 'bottomBar', 'rewardCards', 'milestone', 'journal', 'incomingCall']

  it('match the ViewModel shape and never contain answers', () => {
    expect(views.length).toBeGreaterThan(10)
    for (const { name, view } of views as { name: string; view: Record<string, unknown> }[]) {
      expect(Object.keys(view).sort(), name).toEqual([...keys].sort())
      expect(JSON.stringify(view), name).not.toMatch(/"solution"|"hints"/)
    }
  })

  it('cover every chapter 1 puzzle', () => {
    const names = (views as { name: string }[]).map(v => v.name)
    for (const p of ch.puzzles) expect(names).toContain(`puzzle-${p.id}`)
  })
})

describe('chapter 1 assets', async () => {
  const { default: registry } = await import('../content/assets.json')
  it('registers every asset id the chapter uses', () => {
    const known = new Set(registry.assets.map(a => a.id))
    const used = new Set<string>()
    const walk = (x: unknown) => {
      if (Array.isArray(x)) x.forEach(walk)
      else if (x && typeof x === 'object') Object.entries(x).forEach(([k, v]) => {
        if ((k === 'asset' || k === 'art' || k === 'closeup') && typeof v === 'string') used.add(v)
        else walk(v)
      })
    }
    walk(ch)
    expect([...used].filter(a => !known.has(a))).toEqual([])
  })
})
