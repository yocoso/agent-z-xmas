/**
 * Chapter 8 content proofs: every reference resolves, the talk always ends well and gives at most two clues, the
 * cube key folds the way the script says (checked by folding it here), and every approved line is in the game.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import raw from '../content/ch08/chapter.json'
import registry from '../content/assets.json'
import type { Chapter, Condition, CubeKeyPuzzle, CubeSide, NegotiationPuzzle, Puzzle } from '../src/contracts/chapter'
import type { Drafts } from '../src/contracts/view'
import { check, turnCube } from '../src/engine/puzzles'

const ch = raw as unknown as Chapter
const puzzle = <T extends Puzzle>(id: string) => ch.puzzles.find(p => p.id === id) as T
const ids = (xs: { id: string }[]) => xs.map(x => x.id)
const hotspots = ch.scenes.flatMap(s => s.hotspots)

function refs(c: Condition | undefined, out: { puzzles: string[]; evidence: string[]; items: string[] }) {
  if (!c) return out
  if ('solved' in c) out.puzzles.push(c.solved)
  if ('notSolved' in c) out.puzzles.push(c.notSolved)
  if ('hasEvidence' in c) out.evidence.push(c.hasEvidence)
  if ('lacksEvidence' in c) out.evidence.push(c.lacksEvidence)
  if ('hasItem' in c) out.items.push(c.hasItem)
  if ('lacksItem' in c) out.items.push(c.lacksItem)
  if ('all' in c) c.all.forEach(x => refs(x, out))
  if ('any' in c) c.any.forEach(x => refs(x, out))
  return out
}

describe('chapter 8 content: references', () => {
  it('has unique ids', () => {
    const lines = [...ch.beats.flatMap(b => b.lines), ...ch.nextSteps.map(n => n.line)]
    for (const list of [ch.puzzles, ch.evidence, ch.items, ch.beats, hotspots, lines, ch.scenes]) expect(new Set(ids(list)).size).toBe(list.length)
  })

  it('gives every puzzle three hints, a goal, a recap, an entry, an opening and a solved beat', () => {
    for (const p of ch.puzzles) {
      expect(p.hints, p.id).toHaveLength(3)
      expect(p.goal, p.id).toBeTruthy()
      expect(p.recap, p.id).toBeTruthy()
      if ('hotspot' in p.entry) expect(ids(hotspots)).toContain(p.entry.hotspot)
      else if ('item' in p.entry) expect(JSON.stringify(ch.items.find(i => i.id === (p.entry as { item: string }).item)?.opens)).toContain(`"${p.id}"`)
      else if ('after' in p.entry) expect(ids(ch.puzzles)).toContain(p.entry.after)
      expect(ch.beats.some(b => b.event === `puzzle.open:${p.id}`), p.id).toBe(true)
      expect(ch.beats.some(b => b.event === `puzzle.solved:${p.id}`), p.id).toBe(true)
    }
  })

  it('resolves every puzzle, evidence and item reference', () => {
    const out = { puzzles: [] as string[], evidence: [...(ch.start?.evidence ?? [])], items: [...(ch.start?.items ?? [])] }
    for (const p of ch.puzzles) { refs(p.requires, out); out.evidence.push(...(p.reward.evidence ?? [])) }
    for (const h of hotspots) for (const st of h.states) { refs(st.when, out); if (st.puzzle) out.puzzles.push(st.puzzle) }
    for (const i of ch.items) {
      for (const o of i.opens ? (Array.isArray(i.opens) ? i.opens : [i.opens]) : []) { out.puzzles.push(o.puzzle); refs(o.when, out) }
      for (const st of i.states ?? []) refs(st.when, out)
    }
    for (const b of ch.beats) refs(b.when, out)
    for (const n of ch.nextSteps) refs(n.when, out)
    out.evidence.push(...ch.ending.keyEvidence)
    expect(out.puzzles.filter(x => !ids(ch.puzzles).includes(x))).toEqual([])
    expect(out.evidence.filter(x => !ids(ch.evidence).includes(x))).toEqual([])
    expect(out.items.filter(x => !ids(ch.items).includes(x))).toEqual([])
  })

  it('registers every asset id the chapter uses', () => {
    const known = new Set(registry.assets.map(a => a.id))
    const used = new Set<string>()
    const walk = (v: unknown) => {
      if (Array.isArray(v)) v.forEach(walk)
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) {
        if ((k === 'asset' || k === 'art' || k === 'closeup') && typeof x === 'string') used.add(x)
        else walk(x)
      }
    }
    walk(ch)
    expect([...used].filter(a => !known.has(a))).toEqual([])
  })

  it('makes every wrong answer answer back every time', () => {
    for (const b of ch.beats.filter(x => x.priority === 'feedback')) expect(b.once, b.id).toBe(false)
  })
})

/** Fold the net with the printed side out: returns the face on each side, starting from `front` as seen from outside. */
function fold(net: string[][], front: [number, number]): Record<CubeSide, string> {
  // Unit vectors: x right, y up, z towards the viewer. Each net cell is placed by rolling from its neighbour.
  type V = [number, number, number]
  const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const neg = (a: V): V => [-a[0], -a[1], -a[2]]
  const out: Record<string, string> = {}
  const side = (n: V) => ({ '0,0,1': 'front', '0,0,-1': 'back', '1,0,0': 'right', '-1,0,0': 'left', '0,1,0': 'top', '0,-1,0': 'bottom' } as Record<string, CubeSide>)[n.join(',')]
  // A face's frame: its outward normal, and the directions of "right" and "up" on the printed net
  const seen = new Set<string>()
  const walk = (r: number, c: number, normal: V, right: V, up: V) => {
    const key = `${r},${c}`
    if (seen.has(key) || !net[r]?.[c]) return
    seen.add(key)
    out[side(normal)] = net[r][c]
    // Moving right on the net folds the next face around this face's right edge: its normal becomes `right`
    walk(r, c + 1, right, neg(normal), up)
    walk(r, c - 1, neg(right), normal, up)
    walk(r - 1, c, up, right, neg(normal))
    walk(r + 1, c, neg(up), right, normal)
  }
  walk(front[0], front[1], [0, 0, 1], [1, 0, 0], [0, 1, 0])
  expect(Object.keys(out)).toHaveLength(6)
  void cross
  return out as Record<CubeSide, string>
}
const OPP: Record<CubeSide, CubeSide> = { top: 'bottom', bottom: 'top', front: 'back', back: 'front', left: 'right', right: 'left' }

describe('chapter 8 content: answers', () => {
  it('8.1 every card has a reply, the talk can always end, and only two cards give a clue', () => {
    const p = puzzle<NegotiationPuzzle>('8.1')
    for (const c of p.cards.filter(c => c.kind !== 'end')) expect(ch.beats.some(b => b.event === `p.8.1.card:${c.id}`), c.id).toBe(true)
    expect(p.cards.filter(c => c.kind === 'end')).toHaveLength(1)
    expect(ch.beats.filter(b => b.event === 'puzzle.solved:8.1').map(b => b.id)).toEqual(['b.8.1.bye', 'b.8.1.end2', 'b.8.1.end1', 'b.8.1.done'])
    const clues = p.cards.filter(c => c.learn)
    expect(clues.map(c => c.id)).toEqual(['proof', 'summary'])
    expect(p.solution.maxClues).toBe(clues.length)
    // After the questions NOVA says to pick an offer, or (Day 3 sharing on) explains the summary it has picked; then after the offer
    expect(ch.beats.filter(b => b.event === 'p.8.1.asked').map(b => b.id)).toEqual(['b.8.1.asked', 'b.8.1.queue'])
    expect(ch.beats.filter(b => b.event === 'p.8.1.offered').map(b => b.id)).toEqual(['b.8.1.offered'])
    expect(p.queue).toEqual({ flag: 'carry:share', card: 'summary' })
    expect(ch.carry).toEqual([{ from: 'ch03', choice: '3.2:settings', key: 'share', flag: 'carry:share', fallback: true }])
    // Every board question can be answered by one ask card
    for (const q of p.questions) expect(p.cards.filter(c => c.answers === q.id), q.id).toHaveLength(1)
    // "Send all" is blocked by the Compass, never by NAVIGATOR saying no
    // Each card's reply starts with Agent Z saying the card's words, so the child sees what was asked
    for (const c of p.cards.filter(c => c.kind !== 'end')) for (const b of ch.beats.filter(b => b.event.startsWith(`p.8.1.card:${c.id}`)))
      expect(b.lines[0], b.id).toMatchObject({ speaker: 'Z', text: c.label.startsWith('Send all') ? 'OK. Send all three crystal records.' : c.label })
    expect(ch.beats.find(b => b.event === 'p.8.1.card:all')!.lines[1]).toMatchObject({ speaker: 'COMPASS', text: 'BLOCKED. CRYSTAL RECORDS MUST NOT LEAVE THIS DEVICE.' })
  })

  it('8.2 the net folds into the cube the script describes', () => {
    const p = puzzle<CubeKeyPuzzle>('8.2')
    const faces = p.net.flat().filter(Boolean)
    expect(faces.sort()).toEqual(['EARTH', 'LIFE', 'MOON', 'STAR', 'SUN', 'TIME'])
    const cube = fold(p.net, [1, 1])
    expect(cube).toEqual(p.start)
    // Opposite faces: exactly the three pairs in the solution
    const pairs = (['top', 'front', 'left'] as CubeSide[]).map(sd => [cube[sd], cube[OPP[sd]]].sort().join('|')).sort()
    expect(pairs).toEqual(p.solution.opposites.map(pr => [...pr].sort().join('|')).sort())
    // NOVA's worked example is one of the real opposite pairs, and her line names it
    expect(p.example).toBeDefined()
    expect(pairs).toContain([...p.example!].sort().join('|'))
    const said = ch.beats.find(b => b.id === 'b.8.2.open')!.lines.map(l => l.text).join(' ')
    for (const face of p.example!) expect(said).toContain(face)
    // Every reachable orientation by rolling and turning: 24 of them
    const seen = new Map<string, Record<CubeSide, string>>()
    const queue = [cube]
    while (queue.length) {
      const c = queue.pop()!
      const k = JSON.stringify(c)
      if (seen.has(k)) continue
      seen.set(k, c)
      for (const m of ['up', 'down', 'left', 'right'] as const) queue.push(turnCube(c, m))
    }
    expect(seen.size).toBe(24)
    const all = [...seen.values()]
    // The pictures: a view is possible exactly when some orientation shows it
    for (const v of p.views) {
      const possible = all.some(c => c.top === v.top && c.front === v.front && c.right === v.right)
      expect(possible, v.id).toBe(p.solution.views.includes(v.id))
    }
    expect(p.solution.views).toEqual(['a', 'c'])
    // The impossible ones show two opposite faces
    for (const v of p.views.filter(v => !p.solution.views.includes(v.id))) {
      const opp = p.solution.opposites.some(([a, b]) => [v.top, v.front, v.right].includes(a) && [v.top, v.front, v.right].includes(b))
      expect(opp, v.id).toBe(true)
    }
    // The target pins down one orientation, with SUN on the right; the start is not it
    const hits = all.filter(c => c.top === p.target.top && c.front === p.target.front)
    expect(hits).toHaveLength(1)
    expect(hits[0].right).toBe('SUN')
    expect(check(p, { pairs: [], pick: null, views: [], cube: p.start } satisfies Drafts['cube-key'], 'turn')).toMatchObject({ ok: false })
  })

  it('8.2 pairs and pictures are checked as sets, whatever the order', () => {
    const p = puzzle<CubeKeyPuzzle>('8.2')
    const d = (over: Partial<Drafts['cube-key']>): Drafts['cube-key'] => ({ pairs: [], pick: null, views: [], cube: p.start, ...over })
    expect(check(p, d({ pairs: [['LIFE', 'EARTH'], ['STAR', 'TIME'], ['MOON', 'SUN']] }), 'pairs')).toEqual({ ok: true })
    expect(check(p, d({ pairs: [['EARTH', 'TIME'], ['LIFE', 'STAR'], ['MOON', 'SUN']] }), 'pairs')).toMatchObject({ reason: 'pairs' })
    expect(check(p, d({ views: ['c', 'a'] }), 'views')).toEqual({ ok: true })
    expect(check(p, d({ views: ['a'] }), 'views')).toMatchObject({ reason: 'missing' })
    expect(check(p, d({ views: ['a', 'b', 'c'] }), 'views')).toMatchObject({ reason: 'invalid' })
  })

  it('keeps the crystal facts and the Chapter 7 plan', () => {
    expect(ch.evidence.find(e => e.id === 'ev.life')?.text).toMatch(/Value 3\. ID 2E-4\./)
    expect(ch.start?.evidence).toEqual(['ev.earth', 'ev.time', 'ev.life', 'ev.integration'])
  })
})

describe('chapter 8 content: matches the approved script', () => {
  const page = readFileSync(new URL('../docs/game-script.html', import.meta.url), 'utf8')
  const nvStart = page.indexOf('const NV=') + 'const NV='.length
  const nv = JSON.parse(page.slice(nvStart, page.indexOf(';\n', nvStart))) as Record<string, [string, string[][]][]>
  const chStart = page.indexOf('{"n": 8, "date"')
  const chEnd = page.slice(chStart).search(/,\n\{"?n"?: ?9,/) + chStart
  const entry = JSON.parse(page.slice(chStart, chEnd))
  const game = new Set([...ch.beats.flatMap(b => b.lines), ...ch.nextSteps.map(n => n.line)].map(l => `${l.speaker}|${l.text}`))

  it('has every line from the script artifact', () => {
    const script = [...entry.lines as string[][], ...Object.entries(nv).filter(([id]) => id.startsWith('8.')).flatMap(([, stages]) => stages.flatMap(([, lines]) => lines))]
    expect(script.length).toBeGreaterThan(30)
    expect(script.filter(([speaker, text]) => !game.has(`${speaker}|${text}`))).toEqual([])
  })
})
