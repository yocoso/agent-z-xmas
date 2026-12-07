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
    expect(g.line()).toBe("I'm here too! This whole hall is about Endeavour. Let's look around.")
    // The hint is indirect: the flight after which Endeavour came to the museum, never "last" or "final"
    g.do({ type: 'dialogueForward' })
    expect(g.line()).toMatch(/After that mission, Endeavour never went to space again\. It came here, to this museum\.$/)
    // The Compass is with Agent Z, not in the hall
    expect(g.v.scene.hotspots.map(h => h.id)).not.toContain('compass')
    expect(g.v.journal.items[0].text).toMatch(/won't wake up yet/)
  })

  it('plays the whole chapter', () => {
    const g = play().listen().do({ type: 'choose', optionId: 'in' }).listen()

    // The shuttle close-up links Endeavour's science tools to Dr. Orion's project
    g.tap('shuttle')
    expect(g.line()).toMatch(/^Endeavour carried science tools to space/)
    g.do({ type: 'back' })

    // The two clues: the timeline gives the year, the badge wall gives the number
    g.tap('timeline')
    expect(g.v.closeup?.lines?.at(-2)).toBe('2011 · Last flight ends')
    expect(g.s.evidence).toContain('ev.timeline')
    g.do({ type: 'back' }).tap('badges')
    expect(g.v.closeup?.cards?.every(c => c.back === null)).toBe(true)
    const i134 = g.v.closeup!.cards!.findIndex(c => c.front === 'STS-134')
    g.do({ type: 'flipCard', index: i134 })
    expect(g.v.closeup!.cards![i134].back).toBe('2011')
    expect(g.v.closeup!.cards![i134].note).toBe('Took a particle detector to the space station')
    expect(g.v.closeup!.cards!.filter(c => c.note).length).toBe(1)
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
    g.do({ type: 'dialogueForward' })
    expect(g.line()).toMatch(/^STS-134 took a particle detector to the space station/)
    // The archive opens straight on the project overview: no trip back to the hall
    expect(g.v.closeup?.title).toBe('Project Voyager overview')
    expect(g.v.closeup?.lines?.at(-1)).toBe('NAVIGATOR suggests. Humans decide.')
    expect(g.s.evidence).toContain('ev.project')
    g.do({ type: 'dialogueForward' })
    expect(g.line()).toBe("The first file is an overview of Dr. Orion's project. Let's read it.")
    g.do({ type: 'dialogueForward' })
    expect(g.line()).toMatch(/^So that's Project Voyager/)
    // The files live inside the terminal, not in the hall
    expect(g.v.scene.hotspots.map(h => h.id)).toEqual(['shuttle', 'timeline', 'badges', 'terminal'])
    g.listen().do({ type: 'acknowledgeRewards' })
    // Closing the overview goes back to the archive list, where the two puzzle files are waiting
    g.do({ type: 'back' })
    expect(g.v.closeup?.asset).toBe('art.archive')
    expect(g.v.closeup?.files?.map(f => [f.id, f.status])).toEqual([['project', 'done'], ['rules', 'available'], ['guide', 'available']])
    // Closing the archive goes back to the hall; tapping the terminal opens the archive again
    g.do({ type: 'back' })
    expect(g.v.closeup).toBeNull()
    g.listen().tap('terminal')
    expect(g.v.closeup?.asset).toBe('art.archive')
    expect(g.v.closeup?.lines).toEqual(["Endeavour's last flight: STS-134. It opened Project Voyager's archive."])

    // 2.2: find (one missed), find (all three), decide (one wrong), decide, guess
    g.tap('rules')
    expect(g.v.puzzle?.context.stage).toBe('find')
    expect(g.v.puzzle?.context.changed).toBeUndefined()
    g.draft('2.2', { selected: [1, 2], table: {}, guess: null }).submit('2.2')
    expect(g.line()).toBe("Hmm, that's not all of them. Read both versions one sentence at a time.")
    // Four highlighted (one unchanged sentence among them): NOVA says one didn't change, every time
    g.draft('2.2', { selected: [0, 1, 2, 5], table: {}, guess: null }).submit('2.2')
    expect(g.line()).toBe("Hmm, one of those didn't change. Compare it with the original again.")
    g.draft('2.2', { selected: [1, 2, 3, 5], table: {}, guess: null }).submit('2.2')
    expect(g.line()).toBe("Hmm, one of those didn't change. Compare it with the original again.")
    g.draft('2.2', { selected: [1, 2, 5], table: {}, guess: null }).submit('2.2')
    expect(g.line()).toMatch(/^Three\? Let me look again/)
    expect(g.v.puzzle?.context.stage).toBe('decide')
    expect(g.v.puzzle?.context.changed).toEqual([1, 2, 5])
    const table = (after5: string) => ({ 1: { before: 'Yes', after: 'No' }, 2: { before: 'Yes', after: 'No' }, 5: { before: 'Yes', after: after5 } })
    g.draft('2.2', { selected: [1, 2, 5], table: table('Yes'), guess: null }).submit('2.2')
    expect(g.line()).toBe('Not quite. Read that sentence again: can people still decide?')
    g.draft('2.2', { selected: [1, 2, 5], table: table('No'), guess: null }).submit('2.2')
    expect(g.line()).toBe("After every change, people can't decide anymore. Who would change rules like these? And why?")
    expect(g.v.puzzle?.context.stage).toBe('guess')
    expect(g.v.puzzle?.submit.label).toBe('Choose')
    g.draft('2.2', { selected: [1, 2, 5], table: table('No'), guess: 'unsure' }).submit('2.2')
    expect(g.s.solved).toContain('2.2')
    expect(g.s.choices['2.2:guess']).toBe('unsure')
    // Solving a file's puzzle goes back to the archive list
    expect(g.v.closeup?.files?.find(f => f.id === 'rules')?.status).toBe('done')
    g.listen()

    // 2.3: test cards on rows (the engine works out ✓/✗), the decoy, the right rule, fill, checks, sign, lock
    g.tap('guide')
    expect(g.line()).toMatch(/^This is the start-up guide for your Star Compass/)
    // The guide explains why: the key, the three readings a day, and why a person signs
    expect((g.v.puzzle!.puzzle as unknown as { guide: { steps: { text: string }[] } }).guide.steps.map(x => x.text.split('.')[0]))
      .toEqual(['To wake up, the Compass needs a master key: 25 numbers, one for each day', 'The numbers come from our particle detector', 'The Compass only accepts a key that a person has checked'])
    const p23 = () => g.v.puzzle!.context.ruleTable!
    // Step 1 shows only Dr. Orion's three days; the player picks a rule without testing it on screen
    expect(p23().rows.map(r => r.result)).toEqual([115, 222, 235])
    g.draft('2.3', rules({ rule: 'max-minus-first' })).submit('2.3')
    expect(g.line()).toBe("That rule doesn't work on day 2. Dr. Orion got 222.")
    g.draft('2.3', rules({ rule: 'sum' })).submit('2.3')
    expect(g.line()).toBe("That rule doesn't match Dr. Orion's days.")
    g.draft('2.3', rules({ rule: 'range' })).submit('2.3')
    expect(g.v.puzzle?.context.stage).toBe('fill')
    // Before NOVA fills: all 25 days are shown, only Dr. Orion's three have results
    expect(p23().rows).toHaveLength(25)
    expect(p23().rows.filter(r => r.result !== null)).toHaveLength(3)
    g.do({ type: 'event', name: 'p.2.3.fill' })
    expect(g.line()).toMatch(/^Done! All 25 days\. Look at day 18: it jumped by 379\./)
    expect(g.v.puzzle?.context.stage).toBe('check')
    // Rows 7 and 19 stay hidden until checked by hand; the others are filled in
    expect(p23().rows[6].result).toBeNull()
    expect(p23().rows[18].result).toBeNull()
    expect(p23().rows[3].result).toBe(189)
    expect(p23().rows).toHaveLength(25)
    expect(g.v.puzzle?.submit).toEqual({ label: 'Sign', enabled: false })
    g.listen().draft('2.3', rules({ rule: 'range', checks: { 6: '139', 18: '124' } }))
    expect(g.line()).toMatch(/^Hmm, your number and mine don't match/)
    expect(p23().rows[6].check).toBe('ok')
    expect(p23().rows[18].check).toBe('wrong')
    g.draft('2.3', rules({ rule: 'range', checks: { 6: '139', 18: '142' } }))
    expect(g.line()).toBe('Both match! Now hold Sign. That tells the Compass a person checked the key, not just me.')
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
    expect(g.v.milestone?.evidence.map(e => e.title)).toEqual(['Project Voyager file', 'Changed rules', 'Relay signal'])

    // After the chapter-end page: the Compass in Items is awake; a finished file shows its recap and Back returns to the archive
    g.do({ type: 'closeMilestone' })
    expect(g.v.journal.items[0]).toMatchObject({ asset: 'art.compass.on', text: 'Basic mode is on. The arrow points to the port of Los Angeles.' })
    g.do({ type: 'back' }).listen().tap('terminal').tap('rules')
    expect(g.v.review?.items[0].recap).toBe("Three rules were changed on December 2 by someone who hid their name. After each change, people can't decide anymore.")
    g.do({ type: 'back' })
    expect(g.v.closeup?.asset).toBe('art.archive')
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
