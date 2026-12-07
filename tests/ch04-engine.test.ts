/**
 * Chapter 4 through the engine: the call, the cabin, 4.1 (both plans; NAVIGATOR's is refused by the Compass; testing
 * the parts; finding the broken memory blocks), straight on to 4.2 (self-tests, matching signals to ports and colours)
 * and the chapter-end page.
 */
import { describe, expect, it } from 'vitest'
import raw from '../content/ch04/chapter.json'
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
    lines: () => s.dialogue.lines.slice(s.dialogue.index).map(l => l.text),
    draft: (puzzleId: string, draft: unknown) => g.do({ type: 'draft', puzzleId, draft }),
    submit: (puzzleId: string) => g.do({ type: 'submit', puzzleId }),
  }
  return g
}
const repair = (d: Partial<Drafts['compass-repair']>): Drafts['compass-repair'] => ({ plan: null, tested: [], pick: null, flagged: [], ...d })
const none = { EARTH: null, TIME: null, LIFE: null }
const match = (d: Partial<Drafts['signal-match']>): Drafts['signal-match'] => ({ ran: ['tone', 'memory', 'screen'], port: none, color: none, ...d })
const right = { port: { EARTH: 'cabo', TIME: 'mazatlan', LIFE: 'vallarta' }, color: { EARTH: 'green', TIME: 'blue', LIFE: 'red' } }

function toDiagnose(plan: 'remote' | 'local') {
  const g = play().listen().do({ type: 'choose', optionId: 'in' }).listen().do({ type: 'useItem', id: 'compass' })
  g.listen().draft('4.1', repair({ plan })).submit('4.1')
  return g
}

describe('chapter 4 engine', () => {
  it('starts in the cabin on a sea day with the broken Compass in Items', () => {
    const g = play().listen().do({ type: 'choose', optionId: 'in' })
    expect(g.line()).toMatch(/It's a sea day/)
    expect(g.v.scene.hotspots.map(h => h.id)).toEqual(['program', 'tv', 'window', 'towel'])
    expect(g.v.topBar.itemsAlert).toBe(true)
    expect(g.v.journal.items[0].text).toBe('The screen is blank. It stopped working last night.')
  })

  it("refuses NAVIGATOR's remote repair and goes on by hand; the plan is kept", () => {
    const g = toDiagnose('remote')
    expect(g.lines()).toEqual([
      'REMOTE ACCESS DENIED. HUMAN HANDS ONLY.',
      'The Compass will not accept me. You will have to repair it by hand.',
      "Then let's do it my way. I'm backing up the memory first… Done. Now test each part, from left to right.",
    ])
    expect(g.s.choices['4.1:plan']).toBe('remote')
    expect(g.v.puzzle?.context.stage).toBe('diagnose')
  })

  it('plays the whole chapter', () => {
    const g = toDiagnose('local')
    expect(g.lines()).toEqual(["Then let's do it my way. I'm backing up the memory first… Done. Now test each part, from left to right."])
    expect(g.s.choices['4.1:plan']).toBe('local')
    // Picking before testing, picking a part that passed, picking the display: each gets its own answer
    g.listen().draft('4.1', repair({ plan: 'local', pick: 'memory' })).submit('4.1')
    expect(g.line()).toBe('Test the parts first, from left to right.')
    g.draft('4.1', repair({ plan: 'local', tested: ['power', 'clock', 'receiver', 'memory', 'display'], pick: 'clock' })).submit('4.1')
    expect(g.line()).toBe('That part passed its test. Look for the first one that failed.')
    expect(g.v.puzzle?.context.repair?.results.memory).toEqual({ ok: false, detail: "The numbers don't add up" })
    g.draft('4.1', repair({ plan: 'local', tested: ['power', 'clock', 'receiver', 'memory', 'display'], pick: 'display' })).submit('4.1')
    expect(g.line()).toBe('Display fails because nothing reaches it. Look further up the chain.')
    g.draft('4.1', repair({ plan: 'local', tested: ['power', 'clock', 'receiver', 'memory', 'display'], pick: 'memory' })).submit('4.1')
    expect(g.line()).toMatch(/^Memory! The update scrambled/)
    expect(g.v.puzzle?.context.stage).toBe('restore')

    // Blocks: a good one flagged, then one missing, then the three broken ones
    const tested = { plan: 'local', tested: ['power', 'clock', 'receiver', 'memory', 'display'], pick: 'memory' }
    g.draft('4.1', repair({ ...tested, flagged: [2, 3] })).submit('4.1')
    expect(g.line()).toBe('Block 4 adds up. That one is fine.')
    g.draft('4.1', repair({ ...tested, flagged: [2, 5] })).submit('4.1')
    expect(g.line()).toMatch(/^There's still a broken block in there/)
    g.draft('4.1', repair({ ...tested, flagged: [2, 5, 7] })).submit('4.1')
    expect(g.line()).toMatch(/^Found all three!/)
    expect(g.v.puzzle?.context.stage).toBe('ready')
    expect(g.v.puzzle?.submit).toEqual({ label: 'Restore from backup', enabled: true })
    g.submit('4.1')
    expect(g.s.solved).toContain('4.1')
    expect(g.line()).toBe('MEMORY RESTORED. RESTARTING…')
    expect(g.s.evidence).toContain('ev.update')
    // 4.2 opens straight away in the same screen
    expect(g.v.puzzle?.puzzle.id).toBe('4.2')
    expect(g.v.journal.items[0].text).toBe('Repaired, but not tested yet.')

    // Self-tests; the third reveals the route and the signals' names
    g.listen().do({ type: 'acknowledgeRewards' })
    expect(g.v.puzzle?.context.stage).toBe('selftest')
    g.draft('4.2', match({ ran: ['tone', 'memory'] }))
    expect(g.v.puzzle?.context.ran).toEqual({ tone: 'PASS', memory: 'PASS · all blocks match' })
    g.draft('4.2', match({}))
    expect(g.line()).toMatch(/^ALL TESTS PASSED\. THE 3 SIGNALS FROM THE RELAY ARE BACK/)
    expect(g.v.puzzle?.context.stage).toBe('match')

    // An incomplete match, a wrong one (clue marks), then the right one
    g.listen().draft('4.2', match({ port: { EARTH: 'cabo', TIME: null, LIFE: null } })).submit('4.2')
    expect(g.line()).toMatch(/^Each port and each colour is used once/)
    g.draft('4.2', match({ port: { EARTH: 'mazatlan', TIME: 'cabo', LIFE: 'vallarta' }, color: { EARTH: 'green', TIME: 'blue', LIFE: 'red' } })).submit('4.2')
    expect(g.line()).toBe("Clue 2 doesn't fit. Look at it again.")
    expect(g.v.puzzle?.context.clueMarks).toEqual([true, false, false, true])
    g.draft('4.2', match(right))
    expect(g.v.puzzle?.context.clueMarks).toBeUndefined()
    g.submit('4.2')
    expect(g.s.solved).toContain('4.2')
    expect(g.line()).toMatch(/^EARTH · CABO · GREEN/)

    g.listen()
    expect(g.v.milestone).toMatchObject({ title: 'Mission 4 complete', returnLabel: 'Back to the cabin' })
    expect(g.v.milestone?.evidence.map(e => e.title)).toEqual(['Unsigned update', 'Route decoded', 'Three signals'])
    g.do({ type: 'closeMilestone' })
    expect(g.line()).toBe("Tomorrow we reach Cabo. Let's get some rest.")
    expect(g.v.topBar.itemsAlert).toBeUndefined()
  })

  it('reopens 4.2 from the Compass if the player leaves after 4.1', () => {
    const g = toDiagnose('local').listen()
    g.draft('4.1', repair({ plan: 'local', tested: ['memory'], pick: 'memory' })).submit('4.1')
    g.draft('4.1', repair({ plan: 'local', tested: ['memory'], pick: 'memory', flagged: [2, 5, 7] })).submit('4.1').submit('4.1')
    g.listen().do({ type: 'acknowledgeRewards' }).do({ type: 'back' })
    expect(g.v.puzzle).toBeNull()
    expect(g.v.journal.items[0].opens).toBe(true)
    g.do({ type: 'useItem', id: 'compass' })
    expect(g.v.puzzle?.puzzle.id).toBe('4.2')
  })

  it('shows a reworded line in its new words even if the save holds the old ones', () => {
    const g = play().listen().do({ type: 'choose', optionId: 'in' }).listen().do({ type: 'useItem', id: 'compass' })
    const s = g.s
    const old = { ...s, dialogue: { ...s.dialogue, lines: s.dialogue.lines.map((l, i) => (i === s.dialogue.index ? { ...l, text: 'Old words.' } : l)) } }
    expect(buildView(ch, old).dialogue.current?.text).toBe(g.line())
    expect(buildView(ch, old).dialogue.current?.text).not.toBe('Old words.')
  })

  it('debug "complete chapter" gives a finished Chapter 4', () => {
    const s = completeChapter(ch)
    expect(s.solved.sort()).toEqual(['4.1', '4.2'])
    expect(buildView(ch, s).milestone?.title).toBe('Mission 4 complete')
  })
})
