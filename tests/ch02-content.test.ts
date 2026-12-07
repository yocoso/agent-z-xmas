/**
 * Chapter 2 content proofs: every reference resolves, and every puzzle has exactly the answer the script says.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import raw from '../content/ch02/chapter.json'
import registry from '../content/assets.json'
import type { Chapter, CodeEntryPuzzle, Condition, Puzzle, RuleTablePuzzle, TextComparePuzzle } from '../src/contracts/chapter'
import { applyRule } from '../src/engine/puzzles'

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

describe('chapter 2 content: references', () => {
  it('has unique ids', () => {
    const lines = [...ch.beats.flatMap(b => b.lines), ...ch.nextSteps.map(n => n.line)]
    for (const list of [ch.puzzles, ch.evidence, ch.items, ch.beats, hotspots, lines]) expect(new Set(ids(list)).size).toBe(list.length)
  })

  it('gives every puzzle three hints, a goal, a recap, an opening and a solved beat', () => {
    for (const p of ch.puzzles) {
      expect(p.hints, p.id).toHaveLength(3)
      expect(p.goal, p.id).toBeTruthy()
      expect(p.recap, p.id).toBeTruthy()
      expect(ch.beats.some(b => b.event === `puzzle.open:${p.id}`), p.id).toBe(true)
      expect(ch.beats.some(b => b.event === `puzzle.solved:${p.id}`), p.id).toBe(true)
    }
  })

  it('resolves every puzzle, evidence and item reference', () => {
    const out = { puzzles: [] as string[], evidence: [] as string[], items: [...(ch.start?.items ?? [])] }
    for (const p of ch.puzzles) { refs(p.requires, out); out.evidence.push(...(p.reward.evidence ?? [])) }
    for (const h of hotspots) for (const st of h.states) {
      refs(st.when, out)
      if (st.puzzle) out.puzzles.push(st.puzzle)
      out.puzzles.push(...(st.review ?? []))
      out.evidence.push(...(st.reward?.evidence ?? []))
    }
    for (const b of ch.beats) refs(b.when, out)
    for (const n of ch.nextSteps) refs(n.when, out)
    out.evidence.push(...ch.ending.keyEvidence)
    expect(out.puzzles.filter(x => !ids(ch.puzzles).includes(x))).toEqual([])
    expect(out.evidence.filter(x => !ids(ch.evidence).includes(x))).toEqual([])
    expect(out.items.filter(x => !ids(ch.items).includes(x))).toEqual([])
  })

  it('keeps the last hotspot state and the last next-step line unconditional', () => {
    for (const h of hotspots) expect(h.states.at(-1)?.when, h.id).toBeUndefined()
    expect(ch.nextSteps.at(-1)?.when).toBeUndefined()
  })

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

describe('chapter 2 content: answers', () => {
  it('2.1 the timeline year plus the badge wall give exactly one flight, and it is the answer', () => {
    const p = puzzle<CodeEntryPuzzle>('2.1')
    const wall = hotspots.find(h => h.id === 'badges')!.states[0].cards!
    const timeline = hotspots.find(h => h.id === 'timeline')!.states[0].lines!
    expect(wall).toHaveLength(25)
    const lastYear = timeline.find(l => /Last flight/.test(l))!.slice(0, 4)
    const flights = wall.filter(c => c.back === lastYear).map(c => c.front)
    expect(flights).toEqual([`${p.prefix}${p.solution.code}`])
    // The latest year on the wall is the timeline's last flight
    expect(Math.max(...wall.map(c => Number(c.back)))).toBe(Number(lastYear))
    // Every other Endeavour flight is "known" (gets the "did it fly again?" line); the answer is not
    expect(new Set(p.known)).toEqual(new Set(wall.map(c => c.front.replace(p.prefix, '')).filter(n => n !== p.solution.code)))
    // The wall is not in date order
    const years = wall.map(c => Number(c.back))
    expect(years).not.toEqual([...years].sort((a, b) => a - b))
  })

  it('2.2 the changed sentences are exactly the ones that differ, and after each one people can no longer decide', () => {
    const p = puzzle<TextComparePuzzle>('2.2')
    expect(p.current).toHaveLength(p.original.length)
    const differ = p.current.map((s, i) => (s !== p.original[i] ? i : -1)).filter(i => i >= 0)
    expect([...p.solution.changed].sort()).toEqual(differ)
    for (const i of p.solution.changed) {
      expect(p.solution.decide[i]).toEqual({ before: 'Yes', after: 'No' })
      expect(p.current[i]).toMatch(/NAVIGATOR/)
    }
    expect(p.labels).toEqual(['Yes', 'No'])
    expect(p.question).toBe('Could people decide?')
    // NAVIGATOR is not offered as a suspect in Chapter 2; the hidden name is revealed in Chapter 9
    expect(p.guess.options.map(o => o.id)).toEqual(['team', 'outside', 'unsure'])
    // The log rule is deliberately unchanged (Chapter 9 relies on it)
    expect(p.current[4]).toBe(p.original[4])
  })

  it('2.3 only one rule fits all three given rows, the decoy fits rows 1 and 3, and the checked rows are 139 and 142', () => {
    const p = puzzle<RuleTablePuzzle>('2.3')
    expect(p.rows).toHaveLength(25)
    const given = p.rows.slice(0, p.given)
    const truth = given.map(r => applyRule(p.solution.rule, r))
    expect(truth).toEqual([115, 222, 235])
    const fits = p.rules.filter(r => given.every((row, i) => applyRule(r.id, row) === truth[i])).map(r => r.id)
    expect(fits).toEqual([p.solution.rule])
    const decoy = given.map((row, i) => applyRule('max-minus-first', row) === truth[i])
    expect(decoy).toEqual([true, false, true])
    expect(p.checkRows.map(r => applyRule(p.solution.rule, p.rows[r]))).toEqual([139, 142])
  })
})

describe('chapter 2 content: matches the approved script', () => {
  // The parent approves dialogue on the script artifact (docs/game-script.html). Every Chapter 2 line written there
  // must be in the game, word for word and with the same speaker.
  const page = readFileSync(new URL('../docs/game-script.html', import.meta.url), 'utf8')
  const nvStart = page.indexOf('const NV=') + 'const NV='.length
  const nv = JSON.parse(page.slice(nvStart, page.indexOf(';\n', nvStart))) as Record<string, [string, string[][]][]>
  const chStart = page.indexOf('{"n": 2, "date"')
  const chEnd = page.slice(chStart).search(/,\n\{"?n"?: ?3,/) + chStart
  const opening = JSON.parse(page.slice(chStart, chEnd)).lines as string[][]
  const game = new Set([...ch.beats.flatMap(b => b.lines), ...ch.nextSteps.map(n => n.line)].map(l => `${l.speaker}|${l.text}`))

  it('has every line from the script artifact', () => {
    const script = [...opening, ...Object.entries(nv).filter(([id]) => id.startsWith('2.')).flatMap(([, stages]) => stages.flatMap(([, lines]) => lines))]
    expect(script.length).toBeGreaterThan(30)
    expect(script.filter(([speaker, text]) => !game.has(`${speaker}|${text}`))).toEqual([])
  })

  it('never says "last" or "final" before 2.1 is solved', () => {
    // Beats that can play before 2.1 is solved: the call, the hall, the objects and 2.1 itself
    const early = ch.beats.filter(b => /^(chapter\.start|scene\.enter|hotspot\.tap:(shuttle|timeline|badges)|puzzle\.open:2\.1|p\.2\.1\.)/.test(b.event))
    expect(early.length).toBeGreaterThan(5)
    for (const l of early.flatMap(b => b.lines)) expect(l.text).not.toMatch(/\bfinal\b|\blast (flight|mission|one|time)\b/i)
  })
})
