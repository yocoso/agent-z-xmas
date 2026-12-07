/**
 * Chapter 3 content proofs: every reference resolves, every puzzle has exactly the answer the script says, and
 * every line approved on the script artifact is in the game.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import raw from '../content/ch03/chapter.json'
import registry from '../content/assets.json'
import type { Chapter, ClueLockPuzzle, Condition, Puzzle, SignalMapPuzzle } from '../src/contracts/chapter'
import { clueFits, traceLine } from '../src/engine/puzzles'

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

describe('chapter 3 content: references', () => {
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
      else if ('item' in p.entry) expect(ch.items.find(i => i.id === (p.entry as { item: string }).item)?.opens?.puzzle).toBe(p.id)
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
    for (const i of ch.items) { if (i.opens) out.puzzles.push(i.opens.puzzle); for (const st of i.states ?? []) refs(st.when, out) }
    for (const b of ch.beats) refs(b.when, out)
    for (const n of ch.nextSteps) refs(n.when, out)
    out.evidence.push(...ch.ending.keyEvidence)
    out.items.push(puzzle<SignalMapPuzzle>('3.2').card)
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

describe('chapter 3 content: answers', () => {
  it('3.1 has exactly one code that fits all three clues, and each clue is needed', () => {
    const p = puzzle<ClueLockPuzzle>('3.1')
    const all = Array.from({ length: 10 ** p.dials }, (_, i) => String(i).padStart(p.dials, '0'))
    const fit = (clues: ClueLockPuzzle['clues']) => all.filter(code => clues.every(c => clueFits(c.test, code)))
    expect(fit(p.clues)).toEqual([p.solution.code])
    // Drop any one clue and there is more than one answer
    for (let k = 0; k < p.clues.length; k++) expect(fit(p.clues.filter((_, i) => i !== k)).length, `without clue ${k + 1}`).toBeGreaterThan(1)
    // The deck is the first digit, and it is on the side view
    expect(p.solution.deck).toBe(Number(p.solution.code[0]))
    expect(p.decks).toContain(p.solution.deck)
  })

  it('3.2 each logged position sends its signal to one coast point', () => {
    const p = puzzle<SignalMapPuzzle>('3.2')
    const hits = Object.fromEntries(p.signals.map(sig => [sig.id, traceLine(p, p.log[sig.id], sig).hit]))
    expect(hits).toEqual(p.solution.sources)
    expect(new Set(Object.values(hits)).size).toBe(3)
    // The lighthouse in the daily program is where the log puts the ship at 22:00
    expect(p.log.s22).toEqual(p.lighthouse)
    expect(p.program.some(l => l.startsWith('22:00') && /lighthouse/i.test(l))).toBe(true)
    expect(p.verify.options.map(o => o.id)).toContain(p.solution.verify)
  })
})

describe('chapter 3 content: matches the approved script', () => {
  const page = readFileSync(new URL('../docs/game-script.html', import.meta.url), 'utf8')
  const nvStart = page.indexOf('const NV=') + 'const NV='.length
  const nv = JSON.parse(page.slice(nvStart, page.indexOf(';\n', nvStart))) as Record<string, [string, string[][]][]>
  const chStart = page.indexOf('{"n": 3, "date"')
  const chEnd = page.slice(chStart).search(/,\n\{"?n"?: ?4,/) + chStart
  const opening = JSON.parse(page.slice(chStart, chEnd)).lines as string[][]
  const game = new Set([...ch.beats.flatMap(b => b.lines), ...ch.nextSteps.map(n => n.line)].map(l => `${l.speaker}|${l.text}`))

  it('has every line from the script artifact', () => {
    const script = [...opening, ...Object.entries(nv).filter(([id]) => id.startsWith('3.')).flatMap(([, stages]) => stages.flatMap(([, lines]) => lines))]
    expect(script.length).toBeGreaterThan(30)
    expect(script.filter(([speaker, text]) => !game.has(`${speaker}|${text}`))).toEqual([])
  })

  it('introduces NAVIGATOR only in 3.2, from the new-connection pop-up', () => {
    const speaking = ch.beats.filter(b => b.lines.some(l => l.speaker === 'NAVIGATOR')).map(b => b.event)
    expect(speaking).toEqual(['p.3.2.navigator', 'p.3.2.traced', 'puzzle.solved:3.2'])
    expect(puzzle<SignalMapPuzzle>('3.2').newConnection.afterSeconds).toBe(10)
  })
})
