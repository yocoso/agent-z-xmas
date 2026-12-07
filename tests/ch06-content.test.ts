/**
 * Chapter 6 content proofs: every reference resolves, every puzzle has exactly the answer the script says, and
 * every line approved on the script artifact is in the game.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import raw from '../content/ch06/chapter.json'
import registry from '../content/assets.json'
import type { Chapter, Condition, Puzzle, RecordAuthPuzzle, SequencePuzzle } from '../src/contracts/chapter'
import type { Drafts } from '../src/contracts/view'
import { check, decodePair, emptyDraft, fillPattern } from '../src/engine/puzzles'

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

describe('chapter 6 content: references', () => {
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

describe('chapter 6 content: answers', () => {
  const p61 = () => puzzle<RecordAuthPuzzle>('6.1')
  const draft = (over: Partial<Drafts['record-auth']>) => ({ ...(emptyDraft(p61()) as Drafts['record-auth']), ...over })

  it('6.1 no year passes the claim step, and the two AI years only match', () => {
    const p = p61()
    expect(p.known.sort()).toEqual(['1874', '1992'])
    for (let y = 1000; y <= 2026; y++) {
      const year = String(y)
      const r = check(p, draft({ year }), 'claim')
      expect(r.ok).toBe(false)
      expect(r).toMatchObject({ reason: p.known.includes(year) ? 'matched' : 'nomatch' })
    }
    // NOVA says 1874 and NAVIGATOR 1992, both in the opening beat
    const open = ch.beats.find(b => b.id === 'b.6.1.open')!.lines
    expect(open.find(l => l.speaker === 'NOVA' && /1874/.test(l.text))).toBeTruthy()
    expect(open.find(l => l.speaker === 'NAVIGATOR' && /1992/.test(l.text))).toBeTruthy()
    // Two ways on: "not enough information" and "check the real theatre"
    expect(p.asks.filter(a => a.proceeds).map(a => a.id)).toEqual(['unsure', 'go'])
    expect(p.visit.options.filter(o => !o.proceeds).map(o => o.id)).toEqual(['later'])
  })

  it('6.1 the backup sign gives both years, and only one report passes', () => {
    const p = p61()
    const sign = p.sign.lines.join(' ')
    expect(sign).toMatch(/first opened in 1874/)
    expect(sign).toMatch(/opened again in 1992/)
    expect(p.solution.report).toEqual({ opened: '1874', reopened: '1992' })
    // Every year on the sign, in both boxes, with both answers: exactly one passes
    const years = [...new Set(sign.match(/\d{4}/g)!)]
    const passing: string[] = []
    for (const opened of years) for (const reopened of years) for (const unique of ['yes', 'no']) {
      if (check(p, draft({ report: { opened, reopened }, unique }), 'report').ok) passing.push(`${opened} ${reopened} ${unique}`)
    }
    expect(passing).toEqual(['1874 1992 no'])
    expect(check(p, draft({ report: { opened: '1992', reopened: '1874' }, unique: 'no' }), 'report')).toMatchObject({ reason: 'swapped' })
    expect(check(p, draft({ report: { opened: '1874', reopened: '1943' }, unique: 'no' }), 'report')).toMatchObject({ reason: 'years' })
    expect(check(p, draft({ report: { opened: '1874', reopened: '1992' }, unique: 'yes' }), 'report')).toMatchObject({ reason: 'unique' })
  })

  it('6.1 each backup record has one way to restore it, matching the report', () => {
    const p = p61()
    for (const r of p.records) {
      const ok: string[] = []
      for (let k = 0; k < 100; k++) {
        const digits = String(k).padStart(2, '0')
        const d = draft({ digits: { ...Object.fromEntries(p.records.map(x => [x.id, x.id === r.id ? digits : ''])) } })
        if (fillPattern(r.pattern, d.digits[r.id]) === p.solution.records[r.id]) ok.push(digits)
      }
      expect(ok, r.id).toHaveLength(1)
    }
    expect(p.solution.records).toEqual({ a: p.solution.report.opened, b: p.solution.report.reopened })
    expect(check(p, draft({ digits: { a: '84', b: '92' } }), 'restore')).toEqual({ ok: true })
    expect(check(p, draft({ digits: { a: '84', b: '29' } }), 'restore')).toEqual({ ok: false, reason: 'restore', vars: { n: 'B' } })
  })

  it('6.1 the matrix turns 1874 and 1992 into the key, in time order, and the example is unrelated', () => {
    const p = p61()
    expect(p.matrix).toHaveLength(10)
    p.matrix.forEach(row => expect(row).toHaveLength(10))
    const pairs = [p.solution.records.a, p.solution.records.b].flatMap(y => [y.slice(0, 2), y.slice(2)])
    expect(pairs).toEqual(['18', '74', '19', '92'])
    expect(pairs.map(pair => decodePair(p.matrix, pair)).join('')).toBe(p.solution.key)
    expect(p.solution.key).toBe('DTPY')
    // The worked example: its pair is none of the key's, and the matrix agrees with it
    const [, first, second, row, col, letter] = p.decoder.example.match(/(\d)(\d) → row (\d), column (\d) → (\w)/)!
    expect([first, second]).toEqual([row, col])
    expect(pairs).not.toContain(`${row}${col}`)
    expect(p.matrix[Number(row)][Number(col)]).toBe(letter)
    // Case does not matter; any other key fails with the same Compass line
    expect(check(p, draft({ key: 'dtpy' }), 'decode')).toEqual({ ok: true })
    for (const key of ['PYDT', 'DTYP', 'TDPY']) expect(check(p, draft({ key }), 'decode')).toEqual({ ok: false, reason: 'auth' })
    // The key is never shown to the child before it is solved
    const shown = JSON.stringify({ ...p, solution: undefined, recap: undefined, hints: undefined, stageHints: undefined })
    expect(shown).not.toMatch(/DTPY/i)
    expect(JSON.stringify(ch.beats.filter(b => b.event !== 'puzzle.solved:6.1'))).not.toMatch(/DTPY/i)
  })

  it('6.1 the crystal comes with 6.1, and 6.2 still gives the log', () => {
    expect(p61().reward.evidence).toEqual(['ev.time'])
    expect(puzzle<SequencePuzzle>('6.2').reward.evidence).toEqual(['ev.projectlog', 'ev.doorlog'])
    for (const stage of ['restore', 'decode']) expect(p61().stageHints?.[stage], stage).toHaveLength(3)
  })

  it('6.2 the dates on the pages put them in exactly one order', () => {
    const p = puzzle<SequencePuzzle>('6.2')
    const text = (id: string) => p.pieces.find(x => x.id === id)!.text
    // Minutes since December 1, worked out from what each page says
    const day = 24 * 60
    const t: Record<string, number> = {}
    t.rules = (Number(text('rules').match(/^December (\d+)/)![1]) - 1) * day
    expect(text('ask')).toMatch(/^One week after the rules changed/); t.ask = t.rules + 7 * day
    expect(text('refused')).toMatch(/^Three hours after Dr\. Orion asked/); t.refused = t.ask + 180
    expect(text('split')).toMatch(/^Three days after the pause was refused/); t.split = t.refused + 3 * day
    const [, d, hh, mm] = text('lost').match(/^December (\d+), (\d\d):(\d\d)/)!
    t.lost = (Number(d) - 1) * day + Number(hh) * 60 + Number(mm)
    expect(text('down')).toMatch(/^Forty minutes before the link was lost/); t.down = t.lost - 40
    expect(new Set(Object.values(t)).size).toBe(6)
    expect(Object.keys(t).sort((a, b) => t[a] - t[b])).toEqual(p.solution.order)
    // 07:00 on December 18, the time on Dr. Orion's calendar
    expect(t.down).toBe(17 * day + 7 * 60)
    expect(ch.evidence.find(e => e.id === 'ev.calendar')?.text).toMatch(/December 18 is circled: "DS 07:00"/)
    // No page starts in its right place
    p.pieces.forEach((piece, i) => expect(piece.id).not.toBe(p.solution.order[i]))
  })

  it('6.2 a wrong order names the first page out of place', () => {
    const p = puzzle<SequencePuzzle>('6.2')
    const swapped = [...p.solution.order]; [swapped[2], swapped[3]] = [swapped[3], swapped[2]]
    expect(check(p, swapped)).toEqual({ ok: false, reason: 'misplaced', vars: { n: '3' } })
  })

  it('keeps the crystal facts the later chapters use', () => {
    expect(ch.evidence.find(e => e.id === 'ev.time')?.text).toMatch(/Value 7\. ID 5C-9\./)
    expect(ch.start?.evidence).toEqual(['ev.calendar', 'ev.route', 'ev.deepstar'])
  })
})

describe('chapter 6 content: matches the approved script', () => {
  const page = readFileSync(new URL('../docs/game-script.html', import.meta.url), 'utf8')
  const nvStart = page.indexOf('const NV=') + 'const NV='.length
  const nv = JSON.parse(page.slice(nvStart, page.indexOf(';\n', nvStart))) as Record<string, [string, string[][]][]>
  const chStart = page.indexOf('{"n": 6, "date"')
  const chEnd = page.slice(chStart).search(/,\n\{"?n"?: ?7,/) + chStart
  const opening = JSON.parse(page.slice(chStart, chEnd)).lines as string[][]
  const game = new Set([...ch.beats.flatMap(b => b.lines), ...ch.nextSteps.map(n => n.line)].map(l => `${l.speaker}|${l.text}`))

  it('has every line from the script artifact', () => {
    const script = [...opening, ...Object.entries(nv).filter(([id]) => id.startsWith('6.')).flatMap(([, stages]) => stages.flatMap(([, lines]) => lines))]
    expect(script.length).toBeGreaterThan(20)
    expect(script.filter(([speaker, text]) => !game.has(`${speaker}|${text}`))).toEqual([])
  })
})
