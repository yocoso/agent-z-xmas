/**
 * Chapter 10 content proofs: every reference resolves, and each puzzle's right answers are found by trying every
 * answer (every action set, power set, plate layout, crew plan, box set, build and rule set), so the counts below
 * are all the answers there are. The storm night has a safe choice in every round from every starting point.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import raw from '../content/ch10/chapter.json'
import registry from '../content/assets.json'
import type {
  Chapter, CoveragePuzzle, CrisisPuzzle, ForecastPuzzle, OverridePuzzle, PowerGridPuzzle, Puzzle, SchedulePuzzle, TilingPuzzle, ViewsPuzzle,
} from '../src/contracts/chapter'
import { check } from '../src/engine/puzzles'
import { gridUse, pieceSquares, reaches, stormDraft, turnShape } from '../src/engine/storm'

const ch = raw as unknown as Chapter
const puzzle = <T extends Puzzle>(id: string) => ch.puzzles.find(p => p.id === id) as T
const subsets = <T,>(xs: T[]): T[][] => xs.reduce<T[][]>((acc, x) => [...acc, ...acc.map(a => [...a, x])], [[]])

describe('chapter 10 content: references', () => {
  it('every puzzle has three hints, a goal, a recap, an opening and a solved beat; puzzles chain 10.1 to 10.8', () => {
    for (const p of ch.puzzles) {
      expect(p.hints, p.id).toHaveLength(3)
      expect(p.goal && p.recap, p.id).toBeTruthy()
      expect(ch.beats.some(b => b.event === `puzzle.open:${p.id}`), p.id).toBe(true)
      expect(ch.beats.some(b => b.event === `puzzle.solved:${p.id}`), p.id).toBe(true)
      for (const hs of Object.values(p.stageHints ?? {})) expect(hs).toHaveLength(3)
    }
    expect(ch.puzzles.map(p => p.id)).toEqual(['10.1', '10.2', '10.3', '10.4', '10.5', '10.6', '10.7', '10.8'])
    ch.puzzles.slice(1).forEach((p, i) => expect(p.entry).toEqual({ after: ch.puzzles[i].id }))
  })

  it('resolves evidence, assets and the scene; every wrong answer answers back every time', () => {
    const ev = new Set(ch.evidence.map(e => e.id))
    for (const p of ch.puzzles) for (const e of p.reward.evidence ?? []) expect(ev.has(e), e).toBe(true)
    for (const e of [...ch.start!.evidence!, ...ch.ending.keyEvidence]) expect(ev.has(e), e).toBe(true)
    const known = new Set(registry.assets.map(a => a.id))
    for (const id of ['art.car', 'art.crisisboard', 'hs.board', 'hs.carwindow', 'art.compass.life']) expect(known.has(id), id).toBe(true)
    for (const b of ch.beats.filter(x => x.priority === 'feedback')) expect(b.once, b.id).toBe(false)
    const reasons: Record<string, string[]> = {
      '10.1': ['irreversible', 'costly', 'missing', ...['flare', 'needles', 'arrive', 'phones', 'dec1', 'strength'].map(c => `card:${c}:wrong`),
        ...['warn', 'battery', 'generators', 'close', 'off', 'navigator'].map(x => `act:${x}:wrong`)],
      '10.2': ['spot-extra', 'spot-more', 'over', 'must', 'needs', 'spot-in-plan', 'not-must', 'not-needed', 'keep', 'full'], '10.3': ['overlap', 'vent', 'gaps'],
      '10.4': ['missing', 'clash', 'order', 'late'], '10.5': ['too-many', 'uncovered', 'double'], '10.6': ['top', 'front', 'side'], '10.7': ['code', 'test'], '10.8': ['problems'],
    }
    // Every right answer told straight away has its line too, and every step NOVA explains hides the widget until she is done
    for (const e of [...['warn', 'battery', 'generators', 'sats', 'close', 'off', 'navigator'].map(x => `10.1.act:${x}:right`),
      ...['hospital', 'harbor', 'shelter', 'water', 'radio', 'lights'].map(x => `10.2.on:${x}`), '10.2.spot:harbor', '10.2.spot:water']) {
      expect(ch.beats.find(b => b.event === `p.${e}`)?.priority, e).toBe('feedback')
    }
    for (const e of ['p.10.1.sorted', 'p.10.2.spotted', 'p.10.2.step:needs', 'p.10.2.step:spare', 'p.10.6.floor-ok', 'p.10.6.back-ok']) expect(ch.beats.find(b => b.event === e)?.brief, e).toBe(true)
    for (const [id, rs] of Object.entries(reasons)) for (const r of rs) expect(ch.beats.find(b => b.event === `p.${id}.${r}`)?.priority, `${id} ${r}`).toBe('feedback')
  })

  it('carries the Endeavour record and the crystal order, which make the 10.7 code', () => {
    const text = (id: string) => ch.evidence.find(e => e.id === id)!.text
    expect(ch.evidence.find(e => e.id === 'ev.flight')!.title).toMatch(/STS-134/)
    expect(text('ev.order')).toMatch(/3, 8, 7/)
    expect(puzzle<OverridePuzzle>('10.7').solution.code).toBe('134387')
  })
})

describe('chapter 10 content: every answer tried', () => {
  it('10.1: one sort; exactly two action sets pass (the three needed ones, with or without safe mode)', () => {
    const p = puzzle<ForecastPuzzle>('10.1')
    for (const c of p.cards) expect(p.buckets.map(b => b.id)).toContain(p.solution.bucketOf[c.id])
    const passing = subsets(p.actions.map(a => a.id)).filter(picks => check(p, { sort: {}, picks }, 'prepare').ok)
    expect(passing.map(x => x.join())).toEqual(['warn,battery,generators', 'warn,battery,generators,sats'])
    // Every action that cannot be undone, or costs a lot, is a reason to say no
    expect(p.actions.filter(a => !a.undo).map(a => a.id)).toEqual(p.solution.irreversible)
    expect(p.actions.filter(a => a.cost === 'big' && a.undo).map(a => a.id)).toEqual(p.solution.costly)
  })

  it('10.2: the missed places are what must stay on but the old plan left out; exactly two power sets pass', () => {
    const p = puzzle<PowerGridPuzzle>('10.2')
    expect(p.solution.must.filter(id => !p.plan.includes(id)).sort()).toEqual([...p.solution.missed].sort())
    expect(gridUse(p, p.plan)).toMatchObject({ used: p.total })
    const passing = subsets(p.places.map(x => x.id)).filter(on => check(p, { missed: [], on }, 'share').ok)
    expect(passing.map(x => x.join())).toEqual(['hospital,water,shelter,radio,harbor', 'hospital,water,shelter,radio,harbor,lights'])
  })

  it('10.3: with the I plate given, the other five plates cover the board in exactly one way (turning only)', () => {
    const p = puzzle<TilingPuzzle>('10.3')
    const open = new Set<string>()
    for (let r = 0; r < p.size; r++) for (let c = 0; c < p.size; c++) if (r !== p.vent[0] || c !== p.vent[1]) open.add(`${r}${c}`)
    expect(p.pieces.reduce((n, x) => n + x.cells.length, 0)).toBe(open.size)
    const layouts = new Set<string>()
    const go = (left: typeof p.pieces, used: Map<string, string>) => {
      if (!left.length) { layouts.add([...open].map(k => p.pieces.find(x => x.id === used.get(k))!.label).join('')); return }
      const first = [...open].find(k => !used.has(k))!
      const [r, c] = [Number(first[0]), Number(first[1])]
      for (const piece of left) for (let turn = 0; turn < 4; turn++) {
        const sq = pieceSquares(piece.cells, { r, c, turn }).map(([a, b]) => `${a}${b}`)
        if (sq.every(k => open.has(k) && !used.has(k))) {
          const next = new Map(used); sq.forEach(k => next.set(k, piece.id))
          go(left.filter(x => x !== piece), next)
        }
      }
    }
    const given = new Map<string, string>()
    for (const [id, at] of Object.entries(p.given ?? {})) {
      const piece = p.pieces.find(x => x.id === id)!
      for (const [a, b] of pieceSquares(piece.cells, at)) { expect(open.has(`${a}${b}`)).toBe(true); given.set(`${a}${b}`, id) }
    }
    expect(Object.keys(p.given ?? {})).toEqual(['I'])
    go(p.pieces.filter(x => !p.given?.[x.id]), given)
    expect(layouts.size).toBe(p.solution.layouts)
    expect(p.solution.layouts).toBe(1)
    // Turning four times comes back to the start
    for (const x of p.pieces) expect(turnShape(x.cells, 4)).toEqual(turnShape(x.cells, 0))
  })

  it("10.4: NOVA's plan works for the old jobs; the new job only fits without the branches; must-do plans are found", () => {
    const p = puzzle<SchedulePuzzle>('10.4')
    const ok = (starts: Record<string, number | null>) => check(p, { starts, pick: null }, undefined).ok
    expect(ok({ ...p.start, 'harbor-gen': null })).toBe(false)
    const old = { ...p, solution: { must: p.solution.must.filter(id => id !== 'harbor-gen') } }
    expect(check(old, { starts: p.start, pick: null }, undefined).ok).toBe(true)
    // Every plan, every start hour for every job (or off the plan)
    const hours = Array.from({ length: p.to - p.from }, (_, i) => p.from + i)
    let passing = 0, withBranches = 0
    const go = (i: number, starts: Record<string, number | null>) => {
      if (i === p.tasks.length) { if (ok(starts)) { passing++; if (starts.trees != null) withBranches++ } return }
      const t = p.tasks[i]
      for (const h of [null, ...hours.filter(h => h + t.hours <= p.to)]) go(i + 1, { ...starts, [t.id]: h })
    }
    go(0, {})
    expect(passing).toBeGreaterThan(1)
    expect(withBranches).toBe(0)
  })

  it('10.5: 10 sets of up to five boxes pass (9 of them with five); the fewest is four, in one way', () => {
    const p = puzzle<CoveragePuzzle>('10.5')
    const usable = p.spots.filter(x => !x.flooded).map(x => x.id)
    const passing = subsets(usable).filter(sites => check(p, { sites }, undefined).ok)
    expect(passing).toHaveLength(10)
    expect(passing.filter(x => x.length === 5)).toHaveLength(9)
    expect(Math.min(...passing.map(x => x.length))).toBe(p.solution.fewest)
    expect(passing.filter(x => x.length === 4).map(x => x.join())).toEqual(['B,C,G,K'])
    // Greedy play does not find it: the mast that reaches the most places first (E: water plant, shelter and fire station) is not in it
    expect(reaches(p, 'E')).toHaveLength(3)
  })

  it('10.6: exactly two builds match the drawings; the fewest blocks is 9, in one way', () => {
    const p = puzzle<ViewsPuzzle>('10.6')
    const builds: number[][][] = []
    for (let n = 0; n < (p.max + 1) ** (p.size * p.size); n++) {
      const flat = Array.from({ length: p.size * p.size }, (_, i) => Math.floor(n / (p.max + 1) ** i) % (p.max + 1))
      const heights = Array.from({ length: p.size }, (_, r) => flat.slice(r * p.size, r * p.size + p.size))
      if (check(p, { heights }, undefined).ok) builds.push(heights)
    }
    const blocks = builds.map(h => h.flat().reduce((a, b) => a + b, 0)).sort((a, b) => a - b)
    expect(blocks).toEqual([9, 10])
    expect(blocks[0]).toBe(p.solution.fewest)
  })

  it("10.7: NAVIGATOR's own rules fail; exactly 4 rule sets pass every test, and asking for a yes on warnings is too slow", () => {
    const p = puzzle<OverridePuzzle>('10.7')
    for (const t of p.tests) {
      expect(p.rules.find(r => r.id === t.rule), t.id).toBeTruthy()
      expect(Object.keys(t.outcomes).sort(), t.id).toEqual(p.rules.find(r => r.id === t.rule)!.options.map(o => o.id).sort())
    }
    const run = (settings: Record<string, string>) => check(p, { code: '', settings, ran: null }, 'rules').ok
    expect(run(Object.fromEntries(p.rules.map(r => [r.id, r.start])))).toBe(false)
    let sets: Record<string, string>[] = [{}]
    for (const r of p.rules) sets = sets.flatMap(s => r.options.map(o => ({ ...s, [r.id]: o.id })))
    const passing = sets.filter(run)
    expect(passing).toHaveLength(4)
    for (const s of passing) expect(s).toMatchObject({ goal: 'safe', warn: 'alone', log: 'never', sure: 'say', end: 'over', pause: 'yes' })
    expect(check(p, { code: '134387', settings: {}, ran: null }, 'code').ok).toBe(true)
  })

  it('10.8: every round offers a safe choice from every starting point, every problem has a fix, and the safe list is right', () => {
    const p = puzzle<CrisisPuzzle>('10.8')
    const facts = [{ spare: true, spareBox: true, satsSafe: true, canAsk: true }, { spare: false, spareBox: false, satsSafe: false, canAsk: false },
      { spare: true, spareBox: false, satsSafe: false, canAsk: true }, { spare: false, spareBox: true, satsSafe: true, canAsk: false }]
    for (const f of facts) {
      const has = { spare: f.spare, noSpare: !f.spare, spareBox: f.spareBox, satsSafe: f.satsSafe, canAsk: f.canAsk, cannotAsk: !f.canAsk }
      for (const r of p.rounds) {
        const offered = r.options.filter(o => !o.when || has[o.when])
        expect(offered.some(o => !o.problem), `${r.id} ${JSON.stringify(f)}`).toBe(true)
      }
    }
    const problems = new Set(p.rounds.flatMap(r => r.options.map(o => o.problem).filter(Boolean)))
    for (const k of problems) { expect(p.fixes[k!], k).toBeTruthy(); expect(p.problems[k!], k).toBeTruthy() }
    expect(p.rounds.flatMap(r => r.options.filter(o => !o.problem).map(o => o.id))).toEqual(p.solution.safe)
    for (const r of p.rounds) {
      expect(ch.beats.filter(b => b.event === `p.10.8.round:${r.id}`).length, r.id).toBeGreaterThan(0)
      expect(ch.beats.filter(b => b.event === `p.10.8.ask:${r.id}`), r.id).toHaveLength(1)
      for (const o of r.options) expect(ch.beats.filter(b => b.event === `p.10.8.pick:${o.id}`), o.id).toHaveLength(1)
    }
    expect(stormDraft(p)).toEqual({ round: -1, picks: {}, fixed: [], answer: '' })
  })
})

describe('chapter 10 content: matches the script', () => {
  const md = readFileSync(new URL('../docs/chapters/ch10-script.md', import.meta.url), 'utf8')
  it('has every game line in the script, and the other way round', () => {
    const game = [...ch.beats.flatMap(b => b.lines), ...ch.nextSteps.map(n => n.line)]
    for (const l of game) expect(md.includes(`**${l.speaker}**：${l.text}`), `${l.speaker}: ${l.text}`).toBe(true)
    const script = [...md.matchAll(/\*\*([A-Z0-9 ]+)\*\*：(.+)$/gm)].map(m => `${m[1]}|${m[2]}`)
    const have = new Set(game.map(l => `${l.speaker}|${l.text}`))
    expect(script.filter(x => !have.has(x))).toEqual([])
  })
})
