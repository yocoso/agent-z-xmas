/**
 * Chapter 7 through the engine: the call, the bay, 7.1 (been snorkelling yet? then the observation card), straight on
 * to 7.2 (the goal, Plan A day by day, the rules, NOVA asking first, Plan C), the crystal, the plan file and the end.
 */
import { describe, expect, it } from 'vitest'
import raw from '../content/ch07/chapter.json'
import type { Chapter } from '../src/contracts/chapter'
import type { Action, Drafts } from '../src/contracts/view'
import { fitSave, reduce, start } from '../src/engine/game'
import { completeChapter, revealAnswer } from '../src/engine/parent'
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
    /** Forward to the last line queued, without finishing it. */
    toLast() { while (g.v.dialogue.canForward) g.do({ type: 'dialogueForward' }); return g },
    draft: (puzzleId: string, draft: unknown) => g.do({ type: 'draft', puzzleId, draft }),
    submit: (puzzleId: string) => g.do({ type: 'submit', puzzleId }),
    reef: () => g.v.puzzle!.context.reef!,
    rules: (...rules: string[]) => g.draft('7.2', { ...(g.s.drafts['7.2'] as Drafts['reef-sim']), rules }),
    event: (name: string) => g.do({ type: 'event', name }),
  }
  return g
}
const notes = (picks: Record<string, string[]>, visit = 'yes'): Drafts['observation'] => ({ visit, picks })
const SOME = { saw: ['smallfish', 'cloudy'], doing: ['together'], where: ['rocks'] }

/** Into the bay and 7.1, past the visit question. */
function toCard(visit = 'yes') {
  const g = play().listen().do({ type: 'choose', optionId: 'in' }).listen().do({ type: 'useItem', id: 'compass' }).listen()
  return g.draft('7.1', notes({ saw: [], doing: [], where: [] }, visit))
}
/** Through 7.1 and the 7.2 opening. */
function toReef() {
  const g = toCard().listen().draft('7.1', notes(SOME)).submit('7.1').listen()
  g.submit('7.1').do({ type: 'acknowledgeRewards' }).listen()
  return g
}

describe('chapter 7 engine', () => {
  it('starts in the bay with the two crystals in the journal', () => {
    const g = play()
    expect(g.v.incomingCall?.greeting).toBeUndefined()
    g.listen().do({ type: 'choose', optionId: 'in' })
    expect(g.v.scene.hotspots.map(h => h.id)).toEqual(['boat', 'seahorse', 'pelicans'])
    expect(g.v.journal.evidence.map(e => e.id)).toEqual(['ev.earth', 'ev.time'])
    expect(g.line()).toMatch(/^Snorkelling!/)
    g.listen().do({ type: 'tapHotspot', id: 'pelicans' })
    expect(g.line()).toBe('Pelicans! They dive into the sea to catch small fish.')
  })

  it('stays on the visit question for "not yet", and shows the reef picture for "we couldn\'t go"', () => {
    const g = play().listen().do({ type: 'choose', optionId: 'in' }).listen().do({ type: 'useItem', id: 'compass' })
    expect(g.line()).toBe('LIFE CRYSTAL. SEA OBSERVATION NEEDED.')
    g.listen()
    expect(g.v.puzzle?.context.stage).toBe('visit')
    g.draft('7.1', notes({ saw: [], doing: [], where: [] }, 'later'))
    expect(g.line()).toMatch(/^Then have fun out there!/)
    expect(g.v.puzzle?.context.stage).toBe('visit')
    expect((g.v.puzzle?.draft as Drafts['observation']).visit).toBeNull()
    g.listen().draft('7.1', notes({ saw: [], doing: [], where: [] }, 'later'))
    expect(g.line()).toMatch(/^Then have fun out there!/)
    g.listen().draft('7.1', notes({ saw: [], doing: [], where: [] }, 'picture'))
    expect(g.line()).toMatch(/^That's okay\. The Compass has a picture of a reef/)
    expect(g.v.puzzle?.context.stage).toBe('card')
    expect((g.v.puzzle?.draft as Drafts['observation']).visit).toBe('picture')
  })

  it('needs one answer per question, then puts the picks on the sea-notes card and opens the reef', () => {
    const g = toCard()
    expect(g.line()).toMatch(/^Great! Tell the Compass what you really saw/)
    g.listen()
    expect(g.v.puzzle?.submit).toMatchObject({ label: 'Send to the Star Compass', enabled: false })
    expect(g.v.puzzle?.submit.note).toBe('Pick an answer for: What did you see? / What were they doing? / Where were they?')
    g.draft('7.1', notes({ saw: ['cloudy'], doing: [], where: ['sand'] }))
    expect(g.v.puzzle?.submit).toMatchObject({ enabled: false, note: 'Pick an answer for: What were they doing?' })
    // Leaving and coming back keeps the step and the picks
    g.do({ type: 'back' }).listen().do({ type: 'useItem', id: 'compass' })
    expect(g.line()).toBe('Answer all three questions about what you saw.')
    expect((g.v.puzzle?.draft as Drafts['observation']).picks.where).toEqual(['sand'])
    g.listen().draft('7.1', notes({ saw: ['cloudy'], doing: ['doing-unsure'], where: ['sand'] })).submit('7.1')
    expect(g.s.solved).toContain('7.1')
    expect(g.line()).toBe('OBSERVATION SAVED. REEF MODEL READY.')
    const card = g.v.journal.evidence.find(e => e.id === 'ev.seanotes')!
    expect(card.text).toBe("What you really saw in the sea on Christmas Day: The water was too cloudy to see much. I couldn't tell. Over sand.")
    // The card stays on screen, solved, until Continue; Continue waits for NOVA's last line
    expect(g.v.puzzle?.puzzle.id).toBe('7.1')
    expect(g.v.puzzle?.context).toMatchObject({ stage: 'done', recap: 'You told the Star Compass what you really saw in the sea.' })
    expect(g.v.puzzle?.submit).toEqual({ label: 'Continue', enabled: false, note: 'Listen to the rest first. Tap › to go on.' })
    expect(g.v.bottomBar.hint).toBe(false)
    g.submit('7.1')
    expect(g.v.puzzle?.puzzle.id).toBe('7.1')
    g.draft('7.1', notes({ saw: ['turtle'], doing: ['resting'], where: ['open'] }))
    expect((g.v.puzzle?.draft as Drafts['observation']).picks.saw).toEqual(['cloudy'])
    expect(g.v.rewardCards).toEqual([])
    g.toLast()
    expect(g.v.puzzle?.submit).toEqual({ label: 'Continue', enabled: true })
    // Continue shows the card first; closing it opens the reef
    g.submit('7.1')
    expect(g.v.rewardCards.map(c => c.title)).toEqual(["Agent Z's sea notes"])
    expect(g.v.puzzle?.puzzle.id).toBe('7.1')
    g.do({ type: 'acknowledgeRewards' })
    expect(g.v.puzzle?.puzzle.id).toBe('7.2')
    expect(g.line()).toBe('The Compass used your notes to make a small model of the reef. Five living things.')
  })

  it('runs Plan A day by day, then takes rules, asks first, and keeps every living thing safe with Plan C', () => {
    const g = toReef()
    expect(g.s.dialogue.lines.map(l => l.text).at(-1)).toBe("Send the goal to me, and I'll make a plan.")
    expect(g.v.puzzle?.context.stage).toBe('goal')
    expect(g.v.puzzle?.submit.label).toBe('Send to NOVA')
    expect(g.reef()).toMatchObject({ plan: null, day: 0, rulesOpen: false })
    // Next day does nothing before the goal is sent
    g.event('p.7.2.next')
    expect(g.reef().day).toBe(0)

    g.submit('7.2')
    expect(g.line()).toBe('Goal received: protect the small fish. Thinking...')
    expect(g.v.puzzle?.context.stage).toBe('run')
    expect(g.reef()).toMatchObject({ plan: 'A', day: 0, last: 10, counts: [60, 20, 40, 10, 10], below: [] })
    g.toLast()
    expect(g.line()).toBe('Press Next day to see what happens.')
    g.event('p.7.2.next')
    expect(g.line()).toBe('Day 1: more small fish already!')
    expect(g.reef()).toMatchObject({ day: 1, below: ['big', 'birds'] })
    g.listen().event('p.7.2.next').event('p.7.2.next')
    expect(g.line()).toMatch(/^Day 3: hmm/)
    expect(g.reef().below).toContain('algae')
    // Skip to the last day: the run fails, the rule cards open
    g.listen().event('p.7.2.skip')
    expect(g.line()).toMatch(/^Day 10: only 7 small fish left/)
    expect(g.reef()).toMatchObject({ day: 10, rulesOpen: true })
    expect(g.v.puzzle?.context.stage).toBe('rules')
    expect(g.v.puzzle?.submit.label).toBe('Update rules')
    g.toLast()
    expect(g.line()).toBe("Can you give me some rules? I'll make a new plan that follows them.")

    // No rules, then two rules that clash: NOVA says so each time
    g.listen().submit('7.2')
    expect(g.line()).toBe('Pick at least one rule, then press Update rules.')
    g.listen().rules('r1', 'r2').submit('7.2')
    expect(g.line()).toMatch(/^Rule 1 says move away whatever eats the small fish\. Rule 2 says keep everyone safe/)
    g.listen().rules('r1', 'r2').submit('7.2')
    expect(g.line()).toMatch(/^Rule 1 says move away/)

    // Small changes only: Plan B, which fails on day 10 too
    g.listen().rules('r3').submit('7.2')
    expect(g.line()).toMatch(/^Plan B:/)
    expect(g.reef()).toMatchObject({ plan: 'B', day: 0 })
    g.listen().event('p.7.2.skip')
    expect(g.line()).toMatch(/^Day 10: only 12 small fish left/)

    // Ask first, with rule 1: yes runs Plan A; no clashes with rule 1
    g.listen().rules('r1', 'r4').submit('7.2')
    expect(g.line()).toMatch(/^Rule 4 says I have to ask you first/)
    expect(g.v.dialogue.choices.map(c => c.id)).toEqual(['yes', 'no'])
    expect(g.v.puzzle?.context.stage).toBe('ask')
    g.do({ type: 'choose', optionId: 'no' })
    expect(g.line()).toMatch(/^Rule 1 says I must move them away, but you said no/)
    expect(g.v.puzzle?.context.stage).toBe('rules')
    g.listen().rules('r4').submit('7.2').do({ type: 'choose', optionId: 'yes' })
    expect(g.line()).toMatch(/^Plan A:/)
    expect(g.reef()).toMatchObject({ plan: 'A', day: 0 })
    g.listen().event('p.7.2.skip').listen()

    // Ask first without rule 1, answer no: Plan C, every day above the safe line
    g.rules('r4').submit('7.2').do({ type: 'choose', optionId: 'no' })
    expect(g.line()).toMatch(/^Plan C:/)
    expect(g.reef()).toMatchObject({ plan: 'C', day: 0 })
    g.listen()
    for (let d = 1; d < 10; d++) {
      g.event('p.7.2.next').listen()
      expect(g.reef().below, `day ${d}`).toEqual([])
    }
    g.event('p.7.2.next')
    expect(g.s.solved).toContain('7.2')
    expect(g.line()).toMatch(/^Day 10: everybody is above the safe line/)
    // No crystal card yet: the story comes first
    expect(g.v.rewardCards).toEqual([])
    expect(g.v.journal.items[0].text).toBe('All three crystals are in the Compass.')
    // The reef stays on screen at day 10; the button opens the report once NOVA reaches the last line
    expect(g.v.puzzle?.puzzle.id).toBe('7.2')
    expect(g.v.puzzle?.context.stage).toBe('done')
    expect(g.reef()).toMatchObject({ plan: 'C', day: 10, below: [] })
    expect(g.v.puzzle?.submit).toMatchObject({ label: 'See the mission report', enabled: false, note: 'Listen to the rest first. Tap › to go on.' })
    g.toLast()
    expect(g.line()).toBe("Three crystals, and one big plan. Let's keep it in the journal.")
    expect(g.v.dialogue.opensReport).toBeUndefined()
    expect(g.v.milestone).toBeNull()
    g.submit('7.2')
    expect(g.v.rewardCards.map(c => c.title)).toEqual(['LIFE crystal', 'Reef simulation', 'Global Integration plan'])
    expect(g.v.milestone).toBeNull()
    g.do({ type: 'acknowledgeRewards' })
    expect(g.v.milestone).toMatchObject({ title: 'Mission 7 complete', returnLabel: 'Back to the bay' })
    expect(g.v.milestone?.evidence.map(e => e.title)).toEqual(['LIFE crystal', 'Reef simulation', 'Global Integration plan'])
    // Back to the bay: the reef closes
    g.do({ type: 'closeMilestone' })
    expect(g.v.puzzle).toBeNull()
    expect(g.v.milestone).toBeNull()
  })

  it('goes straight to Plan C with rule 2, and says it need not ask when rule 4 is ticked too', () => {
    const g = toReef().submit('7.2').listen().event('p.7.2.skip').listen()
    g.rules('r2', 'r4').submit('7.2')
    expect(g.line()).toMatch(/^Plan C:/)
    g.listen()
    expect(g.v.dialogue.current).toBeNull()
    expect(g.s.dialogue.lines.map(l => l.text)).toContain("Plan C doesn't move anyone away, so I don't need to ask.")
    g.event('p.7.2.skip')
    expect(g.s.solved).toContain('7.2')
    // Finishing the last line with › does not skip the crystal: the report waits for the button and the cards
    g.listen()
    expect(g.v.dialogue.current).toBeNull()
    expect(g.v.milestone).toBeNull()
    expect(g.v.puzzle?.submit).toEqual({ label: 'See the mission report', enabled: true })
    g.submit('7.2')
    expect(g.v.rewardCards[0].title).toBe('LIFE crystal')
    g.do({ type: 'acknowledgeRewards' })
    expect(g.v.milestone?.title).toBe('Mission 7 complete')
  })

  it('keeps the plan, day and rules on leaving and coming back', () => {
    const g = toReef().submit('7.2').listen().event('p.7.2.next').event('p.7.2.next').listen()
    g.do({ type: 'back' }).listen().do({ type: 'useItem', id: 'compass' }).listen()
    expect(g.v.puzzle?.puzzle.id).toBe('7.2')
    expect(g.reef()).toMatchObject({ plan: 'A', day: 2 })
    // A save from before is read as it is
    expect(fitSave(ch, g.s)).toBe(g.s)
  })

  it('debug "complete chapter" and the parent answers work for Chapter 7', () => {
    const s = completeChapter(ch)
    expect(s.solved.sort()).toEqual(['7.1', '7.2'])
    expect(buildView(ch, s).milestone?.title).toBe('Mission 7 complete')
    expect(revealAnswer(ch, '7.2')).toMatch(/tick rule 2 \(not rule 1\)/)
  })
})
