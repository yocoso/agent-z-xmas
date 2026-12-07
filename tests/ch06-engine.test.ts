/**
 * Chapter 6 through the engine: the call, the old town, 6.1 (have you been to the theatre? then NOVA's notes against
 * the sign), straight on to 6.2 (the project log in order), the crystal, the "which clue has the same time?" question
 * and the chapter end.
 */
import { describe, expect, it } from 'vitest'
import raw from '../content/ch06/chapter.json'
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
type Mark = 'right' | 'wrong'
const notes = (finished: Mark, rubio: Mark, opening: Mark, sixty: Mark, visit = 'yes'): Drafts['history-check'] =>
  ({ visit, marks: { finished, rubio, opening, sixty } })
const ORDER = ['rules', 'ask', 'refused', 'split', 'down', 'lost']

describe('chapter 6 engine', () => {
  it('starts in the old town with the earlier clues in the journal', () => {
    const g = play().listen().do({ type: 'choose', optionId: 'in' })
    expect(g.v.scene.hotspots.map(h => h.id)).toEqual(['theatre', 'pulmonia', 'cathedral'])
    expect(g.v.journal.evidence.map(e => e.id)).toEqual(['ev.calendar', 'ev.route', 'ev.deepstar'])
    expect(g.line()).toMatch(/^My notes are good/)
  })

  it("goes on with the picture of the sign when the family can't go", () => {
    const g = play().listen().do({ type: 'choose', optionId: 'in' }).listen().do({ type: 'useItem', id: 'compass' })
    g.listen().draft('6.1', { visit: 'picture', marks: { finished: null, rubio: null, opening: null, sixty: null } })
    expect(g.line()).toMatch(/^That's okay\. Here's the sign/)
    expect(g.v.puzzle?.context.stage).toBe('check')
    g.do({ type: 'back' }).listen().do({ type: 'useItem', id: 'compass' })
    expect(g.line()).toMatch(/^Mark each of my notes Right or Wrong/)
  })

  it('plays the whole chapter', () => {
    const g = play().listen().do({ type: 'choose', optionId: 'in' }).listen().do({ type: 'useItem', id: 'compass' })
    expect(g.v.puzzle?.puzzle.id).toBe('6.1')
    expect(g.v.puzzle?.context.stage).toBe('visit')
    expect(g.v.puzzle?.submit.enabled).toBe(false)
    // Not been yet: NOVA says what to look for, every time
    for (let i = 0; i < 2; i++) {
      g.listen().draft('6.1', { visit: 'later', marks: { finished: null, rubio: null, opening: null, sixty: null } })
      expect(g.line()).toMatch(/^Then let's go and look!/)
      expect(g.v.puzzle?.context.stage).toBe('visit')
      expect((g.v.puzzle?.draft as Drafts['history-check']).visit).toBeNull()
    }
    g.listen().draft('6.1', { visit: 'yes', marks: { finished: null, rubio: null, opening: null, sixty: null } })
    expect(g.line()).toMatch(/^Great! Did you see the sign/)
    expect(g.v.puzzle?.context.stage).toBe('check')
    // A right note marked wrong is named; the wrong note left as right gets its own line
    g.listen().draft('6.1', notes('right', 'right', 'wrong', 'wrong')).submit('6.1')
    expect(g.line()).toBe('Hmm, the sign agrees with note 4. Read it again.')
    g.listen().draft('6.1', notes('right', 'right', 'right', 'right')).submit('6.1')
    expect(g.line()).toBe("Not yet. One of my notes doesn't match the sign. Read them again, one by one.")
    g.listen().draft('6.1', notes('right', 'right', 'wrong', 'right')).submit('6.1')
    expect(g.s.solved).toContain('6.1')
    expect(g.line()).toBe('TIME RECORD CORRECTED.')
    expect(g.v.puzzle?.puzzle.id).toBe('6.2')

    // The log: a wrong order names the first page out of place
    g.listen()
    expect(g.v.puzzle?.submit.label).toBe('Check')
    g.draft('6.2', ['rules', 'ask', 'split', 'refused', 'down', 'lost']).submit('6.2')
    expect(g.line()).toBe('Not quite. Page 3 is in the wrong place. Read it again: which page does it talk about?')
    g.listen().draft('6.2', ORDER).submit('6.2')
    expect(g.s.solved).toContain('6.2')
    expect(g.line()).toBe('TIME CRYSTAL UNLOCKED. INTEGRITY KEY. VALUE 7. ID 5C-9.')
    expect(g.s.evidence).toEqual(expect.arrayContaining(['ev.time', 'ev.projectlog', 'ev.doorlog']))

    // Which clue has the same time? A wrong pick asks again; the right one brings NAVIGATOR's answer
    g.listen()
    expect(g.v.dialogue.choices.map(c => c.id)).toEqual(['calendar', 'route', 'deepstar'])
    g.do({ type: 'choose', optionId: 'deepstar' })
    expect(g.line()).toBe("Hmm, that one doesn't say December 18. Look again.")
    g.do({ type: 'choose', optionId: 'route' })
    expect(g.line()).toBe("Hmm, that one doesn't say December 18. Look again.")
    g.do({ type: 'choose', optionId: 'calendar' })
    expect(g.line()).toMatch(/^Yes! Dr\. Orion's calendar/)
    g.listen()
    expect(g.v.milestone).toMatchObject({ title: 'Mission 6 complete', returnLabel: 'Back to the old town' })
    expect(g.v.milestone?.evidence.map(e => e.title)).toEqual(['TIME crystal', 'DEEP STAR door log', 'Wall calendar'])
    expect(g.v.journal.items[0].text).toMatch(/Two crystals are in the Compass/)
  })

  it('debug "complete chapter" gives a finished Chapter 6', () => {
    const s = completeChapter(ch)
    expect(s.solved.sort()).toEqual(['6.1', '6.2'])
    expect(buildView(ch, s).milestone?.title).toBe('Mission 6 complete')
  })
})
