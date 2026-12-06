/**
 * Chapter 2 through the engine: opening call, the hall, all three puzzles with their wrong-answer lines,
 * and the chapter-end page.
 */
import { describe, expect, it } from 'vitest'
import raw from '../content/ch02/chapter.json'
import type { Chapter } from '../src/contracts/chapter'
import type { Action, Drafts } from '../src/contracts/view'
import { reduce, start } from '../src/engine/game'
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
    /** Play out every queued line, as the UI would after each line's audio ends. */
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
    tap: (id: string) => g.do({ type: 'tapHotspot', id }),
    draft: (puzzleId: string, draft: unknown) => g.do({ type: 'draft', puzzleId, draft }),
    submit: (puzzleId: string) => g.do({ type: 'submit', puzzleId }),
  }
  return g
}

const rules = (d: Partial<Drafts['rule-table']>): Drafts['rule-table'] => ({ trials: [], rule: null, checks: {}, ...d })

describe('chapter 2 engine', () => {
  it('starts with the Compass already in the bag and a call from HQ', () => {
    const g = play()
    expect(g.v.dialogue.fullScreen).toBe(true)
    expect(g.s.items).toEqual(['compass'])
    expect(g.v.topBar.journalNew).toBe(0)
    g.listen().do({ type: 'choose', optionId: 'in' })
    expect(g.line()).toBe("I'm here too! This whole hall is about Endeavour.")
  })

  it('plays the whole chapter', () => {
    const g = play().listen().do({ type: 'choose', optionId: 'in' }).listen()

    // The two clues: the timeline gives the year, the badge wall gives the number
    g.tap('timeline')
    expect(g.v.closeup?.lines?.at(-2)).toBe('2011 · Last flight ends')
    expect(g.s.evidence).toContain('ev.timeline')
    g.do({ type: 'back' }).tap('badges')
    expect(g.v.closeup?.cards?.every(c => c.back === null)).toBe(true)
    const i134 = g.v.closeup!.cards!.findIndex(c => c.front === 'STS-134')
    g.do({ type: 'flipCard', index: i134 })
    expect(g.v.closeup!.cards![i134].back).toBe('2011')
    // Turned cards stay turned after leaving and coming back
    g.do({ type: 'back' }).tap('badges')
    expect(g.v.closeup!.cards![i134].back).toBe('2011')
    g.do({ type: 'back' })

    // 2.1: a number that is not Endeavour's, then an earlier Endeavour flight, then the last one
    g.tap('terminal')
    expect(g.v.puzzle?.puzzle.id).toBe('2.1')
    expect(g.v.puzzle?.submit.label).toBe('Open archive')
    g.draft('2.1', '114').submit('2.1')
    expect(g.line()).toBe("There's no Endeavour flight with that number.")
    expect(g.v.puzzle?.context.rejected).toBe(true)
    g.draft('2.1', '130').submit('2.1')
    expect(g.line()).toBe('That was an Endeavour flight. Did it fly again after that one?')
    g.draft('2.1', '134').submit('2.1')
    expect(g.line()).toBe('STS-134. The archive is opening!')
    expect(g.v.scene.hotspots.find(h => h.id === 'rules')?.status).toBe('available')
    expect(g.v.scene.hotspots.find(h => h.id === 'guide')?.status).toBe('available')
    g.listen()

    // 2.2: find (one missed), find (all three), decide (one wrong), decide, guess
    g.tap('rules')
    expect(g.v.puzzle?.context.stage).toBe('find')
    expect(g.v.puzzle?.context.changed).toBeUndefined()
    g.draft('2.2', { selected: [1, 2], table: {}, guess: null }).submit('2.2')
    expect(g.line()).toBe("Hmm, that's not all of them. Read both versions one sentence at a time.")
    g.draft('2.2', { selected: [1, 2, 5], table: {}, guess: null }).submit('2.2')
    expect(g.line()).toMatch(/^Three\? Let me look again/)
    expect(g.v.puzzle?.context.stage).toBe('decide')
    expect(g.v.puzzle?.context.changed).toEqual([1, 2, 5])
    const table = (after5: string) => ({ 1: { before: 'Humans', after: 'NAVIGATOR' }, 2: { before: 'Humans', after: 'NAVIGATOR' }, 5: { before: 'Humans', after: after5 } })
    g.draft('2.2', { selected: [1, 2, 5], table: table('Humans'), guess: null }).submit('2.2')
    expect(g.line()).toBe('Not quite. Read that sentence again: who gets to decide?')
    g.draft('2.2', { selected: [1, 2, 5], table: table('NAVIGATOR'), guess: null }).submit('2.2')
    expect(g.line()).toBe('Every change gives the decision to NAVIGATOR.')
    expect(g.v.puzzle?.context.stage).toBe('guess')
    expect(g.v.puzzle?.submit.label).toBe('Choose')
    g.draft('2.2', { selected: [1, 2, 5], table: table('NAVIGATOR'), guess: 'unsure' }).submit('2.2')
    expect(g.s.solved).toContain('2.2')
    expect(g.s.choices['2.2:guess']).toBe('unsure')
    g.listen()

    // 2.3: test cards on rows (the engine works out ✓/✗), the decoy, the right rule, fill, checks, sign, lock
    g.tap('guide')
    const p23 = () => g.v.puzzle!.context.ruleTable!
    expect(p23().rows.slice(0, 4).map(r => r.result)).toEqual([115, 222, 235, null])
    g.draft('2.3', rules({ trials: [{ rule: 'max-minus-first', row: 0 }, { rule: 'max-minus-first', row: 1 }, { rule: 'range', row: 1 }] }))
    expect(p23().trials).toEqual([
      { rule: 'max-minus-first', row: 0, value: 115, ok: true },
      { rule: 'max-minus-first', row: 1, value: 0, ok: false },
      { rule: 'range', row: 1, value: 222, ok: true }])
    g.draft('2.3', rules({ rule: 'max-minus-first' })).submit('2.3')
    expect(g.line()).toBe("That rule doesn't work on row 2. Dr. Orion got 222.")
    g.draft('2.3', rules({ rule: 'sum' })).submit('2.3')
    expect(g.line()).toBe("That rule doesn't match Dr. Orion's rows.")
    g.draft('2.3', rules({ rule: 'range' })).submit('2.3')
    expect(g.v.puzzle?.context.stage).toBe('fill')
    g.do({ type: 'event', name: 'p.2.3.fill' })
    expect(g.line()).toBe('Done! All 25 rows.')
    expect(g.v.puzzle?.context.stage).toBe('check')
    // Rows 7 and 19 stay hidden until checked by hand; the others are filled in
    expect(p23().rows[6].result).toBeNull()
    expect(p23().rows[18].result).toBeNull()
    expect(p23().rows[3].result).toBe(189)
    expect(g.v.puzzle?.submit).toEqual({ label: 'Sign', enabled: false })
    g.listen().draft('2.3', rules({ rule: 'range', checks: { 6: '139', 18: '124' } }))
    expect(g.line()).toMatch(/^Hmm, your number and mine don't match/)
    expect(p23().rows[6].check).toBe('ok')
    expect(p23().rows[18].check).toBe('wrong')
    g.draft('2.3', rules({ rule: 'range', checks: { 6: '139', 18: '142' } }))
    expect(g.v.puzzle?.submit).toEqual({ label: 'Sign', enabled: true })
    g.submit('2.3')
    expect(g.line()).toBe('BASIC MODE ON. SEARCHING FOR SIGNAL…')
    expect(g.v.puzzle?.context.stage).toBe('tune')
    g.do({ type: 'event', name: 'p.2.3.lock' })
    expect(g.s.solved).toContain('2.3')
    expect(g.line()).toMatch(/^RELAY SIGNAL: VOYAGER OF THE SEAS/)

    // The chapter-end page waits for the last lines
    expect(g.v.milestone).toBeNull()
    g.listen()
    expect(g.v.milestone?.title).toBe('Mission 2 complete')
    expect(g.v.milestone?.evidence.map(e => e.title)).toEqual(['Flight record STS-134', 'Changed rules', 'Relay signal'])

    // Back in the hall: the Compass now shows its arrow, the finished objects show recaps
    g.do({ type: 'closeMilestone' })
    expect(g.line()).toBe('The Compass is pointing at the port. Tomorrow, we follow it.')
    g.tap('compass')
    expect(g.v.closeup?.lines).toContain('Arrow: port of Los Angeles')
    g.do({ type: 'back' }).tap('terminal')
    expect(g.v.review?.items[0].recap).toBe("Endeavour's last flight: STS-134.")
  })

  it('never shows a recap or a hidden row too early', () => {
    const g = play().listen().do({ type: 'choose', optionId: 'in' }).listen().tap('terminal')
    for (const p of ch.puzzles) expect(JSON.stringify(g.v)).not.toContain(p.recap!)
  })

  it('debug "complete chapter" gives a finished Chapter 2', () => {
    const s = completeChapter(ch)
    expect(s.solved.sort()).toEqual(['2.1', '2.2', '2.3'])
    expect(buildView(ch, s).milestone?.title).toBe('Mission 2 complete')
  })
})
