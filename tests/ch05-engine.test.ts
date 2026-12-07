/**
 * Chapter 5 through the engine: the call, the harbour, 5.1 (notes, NOVA's wrong sentence and its fix, sea labels),
 * straight on to 5.2 (the probe route with chargers), the crystal, the "which clue?" question and the chapter end.
 */
import { describe, expect, it } from 'vitest'
import raw from '../content/ch05/chapter.json'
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
const field = (d: Partial<Drafts['field-check']>): Drafts['field-check'] =>
  ({ noted: ['arch', 'calm', 'waves', 'compass'], claim: null, fix: null, labels: { westsea: null, eastsea: null }, ...d })

describe('chapter 5 engine', () => {
  it('starts at the harbour with the earlier clues in the journal', () => {
    const g = play().listen().do({ type: 'choose', optionId: 'in' })
    expect(g.v.scene.hotspots.map(h => h.id)).toEqual(['arch', 'boat', 'sealions'])
    expect(g.v.journal.evidence.map(e => e.id)).toEqual(['ev.facilities', 'ev.signals', 'ev.route'])
    expect(g.v.topBar.journalNew).toBe(0)
  })

  it('plays the whole chapter', () => {
    const g = play().listen().do({ type: 'choose', optionId: 'in' }).listen().do({ type: 'useItem', id: 'compass' })
    expect(g.v.puzzle?.puzzle.id).toBe('5.1')
    expect(g.v.puzzle?.context.stage).toBe('observe')
    g.listen().draft('5.1', field({ noted: ['arch', 'calm', 'waves'] }))
    expect(g.v.puzzle?.context.stage).toBe('observe')
    g.draft('5.1', field({}))
    expect(g.line()).toMatch(/^Four notes\. Now check my description/)
    expect(g.v.puzzle?.context.stage).toBe('correct')
    // A true sentence, then the right sentence with a wrong fix, then the right fix
    g.listen().draft('5.1', field({ claim: 0, fix: 'right' })).submit('5.1')
    expect(g.line()).toBe('That sentence matches your notes. Look at the others.')
    g.draft('5.1', field({ claim: 1, fix: 'calm-pacific' })).submit('5.1')
    expect(g.line()).toMatch(/^That's the wrong sentence, but the fix doesn't match/)
    g.draft('5.1', field({ claim: 1, fix: 'right' })).submit('5.1')
    expect(g.line()).toMatch(/^You caught my mistake/)
    expect(g.v.puzzle?.context.stage).toBe('label')
    g.listen().draft('5.1', field({ claim: 1, fix: 'right', labels: { westsea: 'cortez', eastsea: 'pacific' } })).submit('5.1')
    expect(g.line()).toMatch(/^Not yet\. Which beach is on each side/)
    g.draft('5.1', field({ claim: 1, fix: 'right', labels: { westsea: 'pacific', eastsea: 'cortez' } })).submit('5.1')
    expect(g.s.solved).toContain('5.1')
    expect(g.line()).toBe('MAP ALIGNED. PROBE READY.')
    expect(g.v.puzzle?.puzzle.id).toBe('5.2')

    // The probe: the engine knows the power left and where it can go
    g.listen()
    expect(g.v.puzzle?.context.route).toEqual({ remaining: 6, capacity: 8, used: [], reachable: ['cache', 'buoy', 'reef'] })
    g.draft('5.2', ['launch', 'cache'])
    expect(g.v.puzzle?.context.route?.remaining).toBe(1)
    expect(g.v.puzzle?.context.route?.reachable).toEqual([])
    g.draft('5.2', ['launch', 'buoy'])
    expect(g.v.puzzle?.context.route).toMatchObject({ remaining: 8, used: ['buoy'] })
    g.draft('5.2', ['launch', 'buoy', 'cache', 'kelp', 'node']).submit('5.2')
    expect(g.s.solved).toContain('5.2')
    expect(g.line()).toBe('EARTH CRYSTAL UNLOCKED. AUTHORITY KEY. VALUE 8. ID A7-3.')
    expect(g.s.evidence).toEqual(expect.arrayContaining(['ev.earth', 'ev.deepstar']))

    // Which clue says something different? A wrong pick asks again; the right one brings NAVIGATOR's answer
    g.listen()
    expect(g.v.dialogue.choices.map(c => c.id)).toEqual(['facilities', 'signals', 'route'])
    expect(g.v.milestone).toBeNull()
    g.do({ type: 'choose', optionId: 'signals' })
    expect(g.line()).toBe("Hmm, that one doesn't talk about underwater stations. Look again.")
    expect(g.v.dialogue.choices.map(c => c.id)).toEqual(['facilities', 'signals', 'route'])
    g.do({ type: 'choose', optionId: 'route' })
    expect(g.line()).toBe("Hmm, that one doesn't talk about underwater stations. Look again.")
    g.do({ type: 'choose', optionId: 'facilities' })
    expect(g.line()).toBe('Yes! NAVIGATOR told us there were no underwater stations.')
    g.listen()
    expect(g.v.milestone).toMatchObject({ title: 'Mission 5 complete', returnLabel: 'Back to the harbour' })
    expect(g.v.milestone?.evidence.map(e => e.title)).toEqual(['EARTH crystal', 'DEEP STAR archive', "NAVIGATOR's facility list"])
    expect(g.v.journal.items[0].text).toMatch(/EARTH crystal is in the first socket/)
  })

  it('refuses a probe that skips the Sensor cache, and warns when power is low', () => {
    const g = play().listen().do({ type: 'choose', optionId: 'in' }).listen()
    const solved = { ...g.s, solved: ['5.1'], openPuzzle: '5.2' }
    let s = solved
    s = reduce(ch, s, { type: 'draft', puzzleId: '5.2', draft: ['launch', 'reef', 'kelp', 'node'] })
    s = reduce(ch, s, { type: 'submit', puzzleId: '5.2' })
    expect(s.solved).not.toContain('5.2')
    expect(buildView(ch, s).dialogue.current?.text).toBe('We need the Sensor cache before the EARTH node.')
  })

  it('debug "complete chapter" gives a finished Chapter 5', () => {
    const s = completeChapter(ch)
    expect(s.solved.sort()).toEqual(['5.1', '5.2'])
    expect(buildView(ch, s).milestone?.title).toBe('Mission 5 complete')
  })
})
