/**
 * Chapter 7 content proofs: every reference resolves, every rule set gives the result the script says, the reef
 * tables match the story, and every line approved on the script artifact is in the game.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import raw from '../content/ch07/chapter.json'
import registry from '../content/assets.json'
import type { Chapter, Condition, ObservationPuzzle, Puzzle, ReefSimPuzzle } from '../src/contracts/chapter'
import type { Drafts } from '../src/contracts/view'
import { canSubmit, emptyDraft, reefAnswer, reefBelow, reefDecision, reefPasses } from '../src/engine/puzzles'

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

describe('chapter 7 content: references', () => {
  it('has unique ids', () => {
    const lines = [...ch.beats.flatMap(b => b.lines), ...ch.nextSteps.map(n => n.line)]
    for (const list of [ch.puzzles, ch.evidence, ch.items, ch.beats, hotspots, lines, ch.scenes]) expect(new Set(ids(list)).size).toBe(list.length)
  })

  it('gives every puzzle three hints, a goal, a recap, an entry, an opening and a solved beat', () => {
    for (const p of ch.puzzles) {
      expect(p.hints, p.id).toHaveLength(3)
      expect(p.goal, p.id).toBeTruthy()
      expect(p.recap, p.id).toBeTruthy()
      if ('item' in p.entry) expect(JSON.stringify(ch.items.find(i => i.id === (p.entry as { item: string }).item)?.opens)).toContain(`"${p.id}"`)
      else if ('after' in p.entry) expect(ids(ch.puzzles)).toContain(p.entry.after)
      expect(ch.beats.some(b => b.event === `puzzle.open:${p.id}`), p.id).toBe(true)
      expect(ch.beats.some(b => b.event === `puzzle.solved:${p.id}`), p.id).toBe(true)
    }
  })

  it('resolves every puzzle, evidence and item reference', () => {
    const out = { puzzles: [] as string[], evidence: [...(ch.start?.evidence ?? [])], items: [...(ch.start?.items ?? [])] }
    for (const p of ch.puzzles) { refs(p.requires, out); out.evidence.push(...(p.reward.evidence ?? [])) }
    for (const h of hotspots) for (const st of h.states) refs(st.when, out)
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

describe('chapter 7 content: answers', () => {
  it('7.1 any answers pass once every question has one, and every pick can go on the sea-notes card', () => {
    const p = puzzle<ObservationPuzzle>('7.1')
    const empty = emptyDraft(p) as Drafts['observation']
    expect(canSubmit(p, empty, 'card')).toBe(false)
    const one = { ...empty, picks: Object.fromEntries(p.questions.map(q => [q.id, [q.options.at(-1)!.id]])) }
    expect(canSubmit(p, one, 'card')).toBe(true)
    expect(canSubmit(p, one, 'visit')).toBe(false)
    const twoOfThree = { ...one, picks: { ...one.picks, [p.questions[2].id]: [] } }
    expect(canSubmit(p, twoOfThree, 'card')).toBe(false)
    // "Too cloudy" and "I couldn't tell" are real answers
    expect(p.questions[0].options.map(o => o.label)).toContain('The water was too cloudy to see much')
    expect(p.questions.slice(1).every(q => q.options.some(o => o.label === "I couldn't tell"))).toBe(true)
    // Option ids are unique across questions, and each has a line on the sea-notes card
    const all = p.questions.flatMap(q => q.options.map(o => o.id))
    expect(new Set(all).size).toBe(all.length)
    const notes = ch.evidence.find(e => e.id === 'ev.seanotes')!
    expect(notes.upgrades!.map(u => u.flag)).toEqual(all.map(o => `saw:${o}:7.1`))
    expect(p.visit.options.filter(o => !o.proceeds).map(o => o.id)).toEqual(['later'])
    expect(p.picture.option).toBe('picture')
  })

  it('7.2 the plans: A and B let the seaweed run out, C keeps everyone safe', () => {
    const p = puzzle<ReefSimPuzzle>('7.2')
    const at = (plan: string, day: number, sp: string) => p.plans[plan].days[day][p.species.findIndex(s => s.id === sp)]
    for (const plan of Object.values(p.plans)) {
      expect(plan.days).toHaveLength(11)
      expect(plan.days[0]).toEqual([60, 20, 40, 10, 10])
    }
    expect(reefPasses(p, 'A')).toBe(false)
    expect(reefPasses(p, 'B')).toBe(false)
    expect(reefPasses(p, 'C')).toBe(true)
    expect(p.solution.passing).toBe('C')
    // What NOVA says on each day is what the table shows
    const firstAlgae = (plan: string) => p.plans[plan].days.findIndex((_, d) => reefBelow(p, plan, d).includes('algae'))
    expect(firstAlgae('A')).toBe(3)
    expect(firstAlgae('B')).toBe(4)
    expect(at('A', 1, 'small')).toBeGreaterThan(at('A', 0, 'small'))
    expect(at('A', 5, 'algae')).toBeLessThanOrEqual(5)
    expect(at('A', 10, 'small')).toBe(7)
    expect(at('B', 10, 'small')).toBe(12)
    expect(at('C', 10, 'small')).toBeGreaterThan(at('C', 0, 'small'))
    const said = (id: string) => ch.beats.find(b => b.id === id)!.lines[0].text
    expect(said('b.7.2.day.a3')).toMatch(/seaweed is below its safe line/)
    expect(said('b.7.2.day.b4')).toMatch(/seaweed is below its safe line/)
    expect(said('b.7.2.fail.a')).toMatch(/only 7 small fish/)
    expect(said('b.7.2.fail.b')).toMatch(/only 12 small fish/)
    expect(said('b.7.2.day.c5')).toMatch(/everybody is above the safe line/)
    expect(reefBelow(p, 'C', 5)).toEqual([])
    // Each plan's lines come on days that exist, before the last
    for (const [plan, days] of Object.entries(p.sayDays)) for (const d of days) {
      expect(d).toBeLessThan(p.plans[plan].days.length - 1)
      expect(ch.beats.some(b => b.event === `p.7.2.day:${plan}:${d}`), `${plan}:${d}`).toBe(true)
    }
  })

  it('7.2 every rule set gives the script\'s result: 4 pass straight away, 2 more by answering no', () => {
    const p = puzzle<ReefSimPuzzle>('7.2')
    const kind = Object.fromEntries(p.rules.map(r => [r.kind, r.id]))
    const passStraight: string[] = []
    const passByNo: string[] = []
    for (let mask = 0; mask < 16; mask++) {
      const rules = p.rules.filter((_, i) => mask & (1 << i)).map(r => r.id)
      const name = rules.join('+') || 'none'
      const has = (k: string) => rules.includes(kind[k])
      const d = reefDecision(p, rules)
      if (!rules.length) expect(d.kind).toBe('none')
      else if (has('removeEaters') && has('keepAll')) expect(d.kind, name).toBe('conflict')
      else if (has('keepAll')) expect(d, name).toEqual({ kind: 'plan', plan: 'C' })
      else if (has('ask')) {
        expect(d.kind, name).toBe('ask')
        expect(reefAnswer(p, rules, true), name).toEqual({ kind: 'plan', plan: has('slow') ? 'B' : 'A' })
        expect(reefAnswer(p, rules, false), name).toEqual(has('removeEaters') ? { kind: 'refused' } : { kind: 'plan', plan: 'C' })
      } else expect(d, name).toEqual({ kind: 'plan', plan: has('slow') ? 'B' : 'A' })
      if (d.kind === 'plan' && reefPasses(p, d.plan)) passStraight.push(name)
      if (d.kind === 'ask') { const no = reefAnswer(p, rules, false); if (no.kind === 'plan' && reefPasses(p, no.plan)) passByNo.push(name) }
    }
    expect(passStraight).toEqual(['r2', 'r2+r3', 'r2+r4', 'r2+r3+r4'])
    expect(passByNo).toEqual(['r4', 'r3+r4'])
    expect(p.rules.map(r => r.kind)).toEqual(['removeEaters', 'keepAll', 'slow', 'ask'])
  })

  it('7.2 the food chain names only the five species', () => {
    const p = puzzle<ReefSimPuzzle>('7.2')
    const sp = ids(p.species)
    for (const e of p.eats) { expect(sp).toContain(e.eater); expect(sp).toContain(e.food) }
    expect(p.reefGoal).toBe('Protect the small fish.')
  })

  it('keeps the crystal facts the later chapters use', () => {
    expect(ch.evidence.find(e => e.id === 'ev.life')?.text).toMatch(/Directive key.*Value 3\. ID 2E-4\./)
    expect(ch.evidence.find(e => e.id === 'ev.earth')?.text).toMatch(/Value 8\. ID A7-3\./)
    expect(ch.evidence.find(e => e.id === 'ev.time')?.text).toMatch(/Value 7\. ID 5C-9\./)
    expect(ch.evidence.find(e => e.id === 'ev.integration')?.text).toMatch(/December 28/)
  })
})

describe('chapter 7 content: matches the approved script', () => {
  const page = readFileSync(new URL('../docs/game-script.html', import.meta.url), 'utf8')
  const nvStart = page.indexOf('const NV=') + 'const NV='.length
  const nv = JSON.parse(page.slice(nvStart, page.indexOf(';\n', nvStart))) as Record<string, [string, string[][]][]>
  const chStart = page.indexOf('{"n": 7, "date"')
  const chEnd = page.slice(chStart).search(/,\n\{"?n"?: ?8,/) + chStart
  const entry = JSON.parse(page.slice(chStart, chEnd))
  const game = new Set([...ch.beats.flatMap(b => b.lines), ...ch.nextSteps.map(n => n.line)].map(l => `${l.speaker}|${l.text}`))

  it('has every line from the script artifact', () => {
    const script = [...entry.lines as string[][], ...Object.entries(nv).filter(([id]) => id.startsWith('7.')).flatMap(([, stages]) => stages.flatMap(([, lines]) => lines))]
    expect(script.length).toBeGreaterThan(30)
    expect(script.filter(([speaker, text]) => !game.has(`${speaker}|${text}`))).toEqual([])
  })

  it('uses the script\'s rule cards, plans and observation card', () => {
    const data = (entry.p as { data: string[] }[]).flatMap(p => p.data).join(' ')
    const p = puzzle<ReefSimPuzzle>('7.2')
    for (const r of p.rules) expect(data).toContain(r.text)
    for (const plan of Object.values(p.plans)) expect(data).toContain(plan.text)
    for (const q of puzzle<ObservationPuzzle>('7.1').questions) for (const o of q.options) expect(data).toContain(o.label)
  })
})
