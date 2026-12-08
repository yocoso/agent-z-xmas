/**
 * Chapter 6 through the engine: the call, the old town, 6.1 (the broken record, the visit, the field report, the
 * backup records, the decoder and the crystal), straight on to 6.2 (the project log in order), the "which clue has
 * the same time?" question and the chapter end.
 */
import { describe, expect, it } from 'vitest'
import raw from '../content/ch06/chapter.json'
import type { Chapter } from '../src/contracts/chapter'
import type { Action, Drafts } from '../src/contracts/view'
import { fitSave, reduce, start } from '../src/engine/game'
import { completeChapter } from '../src/engine/parent'
import type { Save } from '../src/engine/save'
import { buildView } from '../src/engine/view'

const ch = raw as unknown as Chapter

function play() {
  let s: Save = reduce(ch, start(ch), { type: 'answerCall' })
  const g = {
    get s() { return s },
    get v() { return buildView(ch, s) },
    do(...as: Action[]) { for (const a of as) s = reduce(ch, s, a); return g },
    listen() {
      for (let i = 0; i < 100; i++) {
        const cur = g.v.dialogue.current
        if (!cur || g.v.dialogue.choices.length) break
        const before = s
        g.do({ type: 'dialogueEnded', lineId: cur.id })
        if (s === before) break
      }
      return g
    },
    line: () => g.v.dialogue.current?.text,
    draft: (puzzleId: string, draft: unknown) => g.do({ type: 'draft', puzzleId, draft }),
    submit: (puzzleId: string) => g.do({ type: 'submit', puzzleId }),
  }
  return g
}
const blank: Drafts['record-auth'] = { year: '', visit: null, backup: false, report: { opened: '', reopened: '' }, unique: null, digits: { a: '', b: '' }, cells: [], key: '' }
const ra = (over: Partial<Drafts['record-auth']>): Drafts['record-auth'] => ({ ...blank, ...over })
const ORDER = ['rules', 'ask', 'refused', 'split', 'down', 'lost']

describe('chapter 6 engine', () => {
  it('starts in the old town with the earlier clues in the journal', () => {
    const g = play().listen().do({ type: 'choose', optionId: 'in' })
    expect(g.v.scene.hotspots.map(h => h.id)).toEqual(['theatre', 'pulmonia', 'cathedral'])
    expect(g.v.journal.evidence.map(e => e.id)).toEqual(['ev.calendar', 'ev.route', 'ev.deepstar'])
    expect(g.line()).toMatch(/^I'm sure I can find what's missing!/)
  })

  /** Into 6.1 and on to the visit question. */
  function toVisit() {
    const g = play().listen().do({ type: 'choose', optionId: 'in' }).listen().do({ type: 'useItem', id: 'compass' })
    return g.listen().do({ type: 'event', name: 'p.6.1.ask:go' })
  }

  it("goes on with the backup file when the family can't see the sign, and keeps each step on reopening", () => {
    const g = toVisit().listen().draft('6.1', ra({ visit: 'picture' }))
    expect(g.line()).toMatch(/^That's okay\. The Compass has a backup file/)
    expect(g.v.puzzle?.context.stage).toBe('report')
    g.do({ type: 'back' }).listen().do({ type: 'useItem', id: 'compass' })
    expect(g.v.puzzle?.context.stage).toBe('report')
    expect(g.line()).toBe('Fill in the field report: two years, and one question.')
    expect((g.v.puzzle?.draft as Drafts['record-auth']).visit).toBe('picture')
  })

  it('goes back from the visit question to the record, and on again', () => {
    const g = toVisit().listen()
    expect(g.v.puzzle?.context.stage).toBe('visit')
    g.do({ type: 'event', name: 'p.6.1.back' })
    expect(g.v.puzzle?.context.stage).toBe('claim')
    expect(g.line()).toMatch(/^TIME CRYSTAL\. HISTORICAL AUTHENTICATION/)
    g.listen().draft('6.1', ra({ year: '1874' })).submit('6.1')
    expect(g.line()).toMatch(/^HISTORICAL RECORD MATCHED/)
    g.listen().do({ type: 'event', name: 'p.6.1.ask:unsure' })
    expect(g.v.puzzle?.context.stage).toBe('visit')
    // Back does nothing once the family has been to the theatre
    g.listen().draft('6.1', ra({ year: '1874', visit: 'yes' }))
    g.do({ type: 'event', name: 'p.6.1.back' })
    expect(g.v.puzzle?.context.stage).toBe('report')
  })

  it('keeps its own hints for each step', () => {
    const g = toVisit().listen().draft('6.1', ra({ visit: 'yes' }))
    g.do({ type: 'hint' })
    expect(g.line()).toBe(ch.puzzles[0].hints[0])
    g.listen().draft('6.1', ra({ visit: 'yes', report: { opened: '1874', reopened: '1992' }, unique: 'no' })).submit('6.1')
    expect(g.v.puzzle?.context.stage).toBe('restore')
    expect(g.v.puzzle?.hintsUsed).toBe(0)
    g.listen().do({ type: 'hint' })
    expect(g.line()).toBe(ch.puzzles[0].stageHints!.restore[0])
  })

  it('plays the whole chapter', () => {
    const g = play().listen().do({ type: 'choose', optionId: 'in' }).listen().do({ type: 'useItem', id: 'compass' })
    expect(g.v.puzzle?.puzzle.id).toBe('6.1')
    expect(g.v.puzzle?.context.stage).toBe('claim')
    expect(g.line()).toBe('TIME CRYSTAL. HISTORICAL AUTHENTICATION. YEAR MISSING. AUTHENTICATION REQUIRED.')
    expect(g.v.puzzle?.submit).toEqual({ label: 'Try this year', enabled: false })
    // Both AI years match a real event but don't authenticate; another year has no record
    for (const year of ['1874', '1992']) {
      g.listen().draft('6.1', ra({ year })).submit('6.1')
      expect(g.line()).toMatch(/^HISTORICAL RECORD MATCHED\. AUTHENTICATION INCOMPLETE\./)
      expect(g.v.puzzle?.context.stage).toBe('claim')
    }
    g.listen().draft('6.1', ra({ year: '1900' })).submit('6.1')
    expect(g.line()).toBe('NO RECORD FOUND FOR 1900.')
    // Asking does not move on, and can be done again
    for (let i = 0; i < 2; i++) {
      g.listen().do({ type: 'event', name: 'p.6.1.ask:navigator' })
      expect(g.line()).toMatch(/^My record is about the opening ceremony in 1992/)
    }
    g.listen().do({ type: 'event', name: 'p.6.1.ask:sources' })
    expect(g.line()).toMatch(/^SOURCE 1: OPENING CEREMONY, 1874/)
    expect(g.v.puzzle?.context.stage).toBe('claim')
    // Not enough information: on to the theatre
    g.listen().do({ type: 'event', name: 'p.6.1.ask:unsure' })
    expect(g.line()).toMatch(/^You might be right\./)
    expect(g.v.puzzle?.context.stage).toBe('visit')
    expect(g.v.puzzle?.submit.enabled).toBe(false)
    // Not been yet: NOVA says what to look for, every time
    for (let i = 0; i < 2; i++) {
      g.listen().draft('6.1', ra({ visit: 'later' }))
      expect(g.line()).toMatch(/^Then let's go and look!/)
      expect(g.v.puzzle?.context.stage).toBe('visit')
      expect((g.v.puzzle?.draft as Drafts['record-auth']).visit).toBeNull()
    }
    g.listen().draft('6.1', ra({ visit: 'yes' }))
    expect(g.line()).toBe('Great! Which years did the sign give? Fill in the field report.')
    expect(g.v.puzzle?.context.stage).toBe('report')
    expect(g.v.puzzle?.submit).toEqual({ label: 'Send report', enabled: false })
    // The report: swapped years, a wrong year, then "yes" — each has its own line
    const report = (opened: string, reopened: string, unique: string) => g.listen().draft('6.1', ra({ visit: 'yes', report: { opened, reopened }, unique })).submit('6.1')
    report('1992', '1874', 'no')
    expect(g.line()).toBe('Those are the right years, but in the wrong boxes. Which one came first?')
    report('1874', '1975', 'no')
    expect(g.line()).toMatch(/^Hmm, check the years again\./)
    report('1874', '1992', 'yes')
    expect(g.line()).toMatch(/^If yes, which year\?/)
    report('1874', '1992', 'no')
    expect(g.line()).toBe('EVIDENCE REVIEW COMPLETE. ORIGINAL EVENT CANNOT BE UNIQUELY IDENTIFIED.')
    expect(g.v.puzzle?.context.stage).toBe('restore')
    // The backup records
    const kept = g.v.puzzle!.draft as Drafts['record-auth']
    g.listen().draft('6.1', { ...kept, digits: { a: '84', b: '29' } }).submit('6.1')
    expect(g.line()).toBe("Record B doesn't match your field report yet. Which event is it about?")
    g.listen().draft('6.1', { ...kept, digits: { a: '84', b: '92' } }).submit('6.1')
    expect(g.line()).toBe('RECORDS RESTORED. TIME DECODER UNLOCKED.')
    expect(g.v.puzzle?.context.stage).toBe('decode')
    expect(g.v.puzzle?.context.years).toEqual({ a: '1874', b: '1992' })
    expect(g.v.puzzle?.submit).toEqual({ label: 'Unlock TIME crystal', enabled: false })
    // The key: the wrong order fails, as often as needed; lower case is fine
    const decode = g.v.puzzle!.draft as Drafts['record-auth']
    for (let i = 0; i < 2; i++) {
      g.listen().draft('6.1', { ...decode, key: 'PYDT' }).submit('6.1')
      expect(g.line()).toMatch(/^AUTHENTICATION FAILED\./)
    }
    expect(g.s.evidence).not.toContain('ev.time')
    g.listen().draft('6.1', { ...decode, cells: ['1,8'], key: 'dtpy' }).submit('6.1')
    expect(g.s.solved).toContain('6.1')
    expect(g.line()).toBe('AUTHENTICATION SUCCESSFUL. TIME CRYSTAL RECOVERED.')
    expect(g.s.evidence.filter(e => e === 'ev.time')).toHaveLength(1)
    expect(g.v.rewardCards.map(c => c.title)).toEqual(['TIME crystal'])
    expect(g.v.journal.items[0].text).toMatch(/Two crystals are in the Compass/)
    expect(g.v.puzzle?.puzzle.id).toBe('6.2')
    g.do({ type: 'acknowledgeRewards' })

    // The log: a wrong order names the first page out of place
    g.listen()
    expect(g.v.puzzle?.submit.label).toBe('Check')
    g.draft('6.2', ['rules', 'ask', 'split', 'refused', 'down', 'lost']).submit('6.2')
    expect(g.line()).toBe('Not quite. Page 3 is in the wrong place. Read it again: which page does it talk about?')
    g.listen().draft('6.2', ORDER).submit('6.2')
    expect(g.s.solved).toContain('6.2')
    expect(g.line()).toBe('PROJECT LOG RESTORED.')
    expect(g.s.evidence).toEqual(expect.arrayContaining(['ev.time', 'ev.projectlog', 'ev.doorlog']))
    expect(g.s.evidence.filter(e => e === 'ev.time')).toHaveLength(1)

    // Which clue has the same time? A wrong pick asks again; the right one brings NAVIGATOR's answer
    g.listen()
    expect(g.v.dialogue.choices.map(c => c.id)).toEqual(['calendar', 'route', 'deepstar'])
    g.do({ type: 'choose', optionId: 'deepstar' })
    expect(g.line()).toBe("Hmm, that one doesn't say December 18. Look again.")
    g.do({ type: 'choose', optionId: 'route' })
    expect(g.line()).toBe("Hmm, that one doesn't say December 18. Look again.")
    g.do({ type: 'choose', optionId: 'calendar' })
    expect(g.line()).toMatch(/^Yes! Dr\. Orion's calendar/)
    expect(g.v.dialogue.opensReport).toBeUndefined()
    while (g.v.dialogue.canForward) g.do({ type: 'dialogueForward' })
    expect(g.v.dialogue.opensReport).toBe(true)
    expect(g.v.milestone).toBeNull()
    g.listen()
    expect(g.v.milestone).toMatchObject({ title: 'Mission 6 complete', returnLabel: 'Back to the old town' })
    expect(g.v.milestone?.evidence.map(e => e.title)).toEqual(['TIME crystal', 'DEEP STAR door log', 'Wall calendar'])
  })

  it('debug "complete chapter" gives a finished Chapter 6', () => {
    const s = completeChapter(ch)
    expect(s.solved.sort()).toEqual(['6.1', '6.2'])
    expect(buildView(ch, s).milestone?.title).toBe('Mission 6 complete')
  })
  it('resets a 6.1 left half-done by the old sign check (saved before the redesign)', () => {
    const g = play().listen().do({ type: 'choose', optionId: 'in' }).listen().do({ type: 'useItem', id: 'compass' }).listen()
    const old: Save = { ...g.s, flags: [...g.s.flags, 'visited:6.1'], drafts: { ...g.s.drafts, '6.1': { visit: 'yes', marks: { 1: 'right' } } } }
    expect(() => buildView(ch, old)).toThrow()
    const s = fitSave(ch, old)
    expect(s.drafts['6.1']).toBeUndefined()
    expect(s.flags).not.toContain('visited:6.1')
    let t = reduce(ch, s, { type: 'useItem', id: 'compass' })
    for (let cur = buildView(ch, t).dialogue.current; cur; cur = buildView(ch, t).dialogue.current) t = reduce(ch, t, { type: 'dialogueEnded', lineId: cur.id })
    const v = buildView(ch, t)
    expect(v.puzzle?.puzzle.id).toBe('6.1')
    expect(v.puzzle?.context.stage).toBe('claim')
    expect(fitSave(ch, s)).toBe(s)
  })
})
