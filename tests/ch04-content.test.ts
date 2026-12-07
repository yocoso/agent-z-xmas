/**
 * Chapter 4 content proofs: every reference resolves, every puzzle has exactly the answer the script says, and
 * every line approved on the script artifact is in the game.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import raw from '../content/ch04/chapter.json'
import registry from '../content/assets.json'
import type { Chapter, CompassRepairPuzzle, Condition, Puzzle, SignalMatchPuzzle } from '../src/contracts/chapter'
import { brokenBlocks, matchComplete, matchFits } from '../src/engine/puzzles'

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

describe('chapter 4 content: references', () => {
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
    const out = { puzzles: [] as string[], evidence: [] as string[], items: [...(ch.start?.items ?? [])] }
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

describe('chapter 4 content: answers', () => {
  it('4.1 the first part to fail is the first failing part in the chain, and exactly blocks 3, 6 and 8 are broken', () => {
    const p = puzzle<CompassRepairPuzzle>('4.1')
    expect(p.parts.find(x => !x.ok)?.id).toBe(p.solution.part)
    // Every part after the broken one fails too (that is why the display is blank)
    const at = p.parts.findIndex(x => x.id === p.solution.part)
    expect(p.parts.slice(at).every(x => !x.ok)).toBe(true)
    expect(p.parts.slice(0, at).every(x => x.ok)).toBe(true)
    expect(brokenBlocks(p).map(i => i + 1)).toEqual([3, 6, 8])
    // Sums stay small for a nine-year-old
    expect(Math.max(...p.blocks.map(b => b[3]))).toBeLessThanOrEqual(40)
    expect(p.plans.map(x => x.id)).toContain(p.refusedPlan)
  })

  it('4.2 exactly one match fits all four clues, and each clue is needed', () => {
    const p = puzzle<SignalMatchPuzzle>('4.2')
    const perms = <T,>(xs: T[]): T[][] => xs.length ? xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map(r => [x, ...r])) : [[]]
    const all = perms(p.ports.map(x => x.id)).flatMap(ps => perms(p.colors.map(x => x.id)).map(cs => ({
      port: Object.fromEntries(p.signals.map((s, i) => [s, ps[i]])), color: Object.fromEntries(p.signals.map((s, i) => [s, cs[i]])) })))
    expect(all).toHaveLength(36)
    const fit = (clues: SignalMatchPuzzle['clues']) => all.filter(m => matchComplete(p, m) && clues.every(c => matchFits(p, c.test, m.port, m.color)))
    expect(fit(p.clues)).toEqual([p.solution])
    for (let k = 0; k < p.clues.length; k++) expect(fit(p.clues.filter((_, i) => i !== k)).length, `without clue ${k + 1}`).toBeGreaterThan(1)
    // Nothing lines up on screen: no signal sits above its own colour card or its own port card
    const tray = p.trayPorts ?? p.ports.map(x => x.id)
    expect(tray.slice().sort()).toEqual(p.ports.map(x => x.id).sort())
    p.signals.forEach((sig, i) => {
      expect(p.colors[i].id, `${sig} colour`).not.toBe(p.solution.color[sig])
      expect(tray[i], `${sig} port`).not.toBe(p.solution.port[sig])
    })
  })
})

describe('chapter 4 content: matches the approved script', () => {
  const page = readFileSync(new URL('../docs/game-script.html', import.meta.url), 'utf8')
  const nvStart = page.indexOf('const NV=') + 'const NV='.length
  const nv = JSON.parse(page.slice(nvStart, page.indexOf(';\n', nvStart))) as Record<string, [string, string[][]][]>
  const chStart = page.indexOf('{"n": 4, "date"')
  const chEnd = page.slice(chStart).search(/,\n\{"?n"?: ?5,/) + chStart
  const opening = JSON.parse(page.slice(chStart, chEnd)).lines as string[][]
  const game = new Set([...ch.beats.flatMap(b => b.lines), ...ch.nextSteps.map(n => n.line)].map(l => `${l.speaker}|${l.text}`))

  it('has every line from the script artifact', () => {
    const script = [...opening, ...Object.entries(nv).filter(([id]) => id.startsWith('4.')).flatMap(([, stages]) => stages.flatMap(([, lines]) => lines))]
    expect(script.length).toBeGreaterThan(20)
    expect(script.filter(([speaker, text]) => !game.has(`${speaker}|${text}`))).toEqual([])
  })
})
