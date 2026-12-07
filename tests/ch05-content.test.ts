/**
 * Chapter 5 content proofs: every reference resolves, every puzzle has exactly the answer the script says, and
 * every line approved on the script artifact is in the game.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import raw from '../content/ch05/chapter.json'
import registry from '../content/assets.json'
import type { Chapter, Condition, FieldCheckPuzzle, Puzzle, RoutePuzzle } from '../src/contracts/chapter'
import { routeVisitsInOrder, routeWalk } from '../src/engine/puzzles'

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

describe('chapter 5 content: references', () => {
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
    for (const sc of ch.scenes) refs(sc.when, out)
    for (const h of hotspots) for (const st of h.states) {
      refs(st.when, out)
      if (st.puzzle) out.puzzles.push(st.puzzle)
      out.puzzles.push(...(st.review ?? []))
      out.items.push(...(st.take?.reward.items ?? []))
    }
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

describe('chapter 5 content: answers', () => {
  it('5.1 asks first, and exactly one way of placing the sea names fits the facts and the picture', () => {
    const p = puzzle<FieldCheckPuzzle>('5.1')
    // "Not yet" waits; the two other answers go on to the map
    expect(p.visit.options.filter(o => !o.proceeds).map(o => o.id)).toEqual(['later'])
    expect(p.visit.options.filter(o => o.proceeds)).toHaveLength(2)
    // The picture (art brief, src/assets/ch05/panorama.webp): big waves on the west, calm water on the east
    const picture: Record<string, RegExp> = { west: /big, strong waves/, east: /calm/ }
    const fact = (label: string) => p.facts.find(f => f.includes(label)) ?? ''
    const fits = (side: string, label: string) => picture[side].test(fact(label)) && !/far from here/.test(fact(label))
    const ways: string[] = []
    for (const w of p.labels) for (const e of p.labels) {
      if (w.id !== e.id && fits('west', w.text) && fits('east', e.text)) ways.push(`${w.id}/${e.id}`)
    }
    expect(ways).toEqual([`${p.solution.labels.westsea}/${p.solution.labels.eastsea}`])
    const side = (id: string) => p.map.areas.find(a => a.id === id)!.side
    expect(Object.entries(p.solution.labels).map(([area, label]) => `${side(area)}:${label}`).sort()).toEqual(['east:cortez', 'west:pacific'])
    // Three distractors, each ruled out by a fact
    expect(p.labels).toHaveLength(5)
    for (const l of p.labels.filter(x => !Object.values(p.solution.labels).includes(x.id))) expect(fact(l.text), l.text).toMatch(/far from here/)
  })

  it('5.2 exactly two walks reach the EARTH node, even allowing revisits', () => {
    const p = puzzle<RoutePuzzle>('5.2')
    const next = (at: string) => p.edges.filter(([a, b]) => a === at || b === at).map(([a, b]) => (a === at ? b : a))
    const valid: string[] = []
    const go = (walk: string[]) => {
      const w = routeWalk(p, walk)
      if (w.ranOut || walk.length > 10) return
      if (walk.at(-1) === p.finish) { if (routeVisitsInOrder(p, walk) && w.remaining >= p.minimumRemaining) valid.push(walk.join('-')); return }
      for (const n of next(walk.at(-1)!)) go([...walk, n])
    }
    go([p.start])
    expect(valid.sort()).toEqual(['launch-buoy-cache-kelp-node', 'launch-reef-buoy-cache-kelp-node'])
    expect(valid).toContain(p.solution.example.join('-'))
    // The direct way is not enough
    expect(routeWalk(p, ['launch', 'cache', 'node']).ranOut).toBe(true)
  })

  it('starts with the earlier chapters\' clues the ending needs', () => {
    expect(ch.start?.evidence).toContain('ev.facilities')
    expect(ch.evidence.find(e => e.id === 'ev.facilities')?.text).toMatch(/Underwater stations: none/)
  })
})

describe('chapter 5 content: matches the approved script', () => {
  const page = readFileSync(new URL('../docs/game-script.html', import.meta.url), 'utf8')
  const nvStart = page.indexOf('const NV=') + 'const NV='.length
  const nv = JSON.parse(page.slice(nvStart, page.indexOf(';\n', nvStart))) as Record<string, [string, string[][]][]>
  const chStart = page.indexOf('{"n": 5, "date"')
  const chEnd = page.slice(chStart).search(/,\n\{"?n"?: ?6,/) + chStart
  const opening = JSON.parse(page.slice(chStart, chEnd)).lines as string[][]
  const game = new Set([...ch.beats.flatMap(b => b.lines), ...ch.nextSteps.map(n => n.line)].map(l => `${l.speaker}|${l.text}`))

  it('has every line from the script artifact', () => {
    const script = [...opening, ...Object.entries(nv).filter(([id]) => id.startsWith('5.')).flatMap(([, stages]) => stages.flatMap(([, lines]) => lines))]
    expect(script.length).toBeGreaterThan(20)
    expect(script.filter(([speaker, text]) => !game.has(`${speaker}|${text}`))).toEqual([])
  })
})
