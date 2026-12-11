/**
 * Chapter 9 through the engine: the call, 9.1 (order and turns on one page), 9.2 (questions, then an answer and the card
 * that proves it false; both wrong reasons), the ending call with the Chapter 2 guess, and the chapter-end page.
 */
import { describe, expect, it } from 'vitest'
import raw from '../content/ch09/chapter.json'
import type { Chapter, LayerStackPuzzle } from '../src/contracts/chapter'
import type { Action, Drafts } from '../src/contracts/view'
import { reduce, start } from '../src/engine/game'
import { completeChapter, revealAnswer } from '../src/engine/parent'
import type { Save } from '../src/engine/save'
import { buildView } from '../src/engine/view'

const ch = raw as unknown as Chapter
const p91 = ch.puzzles[0] as LayerStackPuzzle

function play(flags: string[] = []) {
  let s: Save = reduce(ch, { ...start(ch), flags }, { type: 'answerCall' })
  const g = {
    get s() { return s },
    get v() { return buildView(ch, s) },
    do(...as: Action[]) { for (const a of as) s = reduce(ch, s, a); return g },
    listen() {
      for (let i = 0; i < 200; i++) {
        const cur = g.v.dialogue.current
        if (!cur || g.v.dialogue.choices.length) break
        const before = s
        g.do({ type: 'dialogueEnded', lineId: cur.id })
        if (s === before) break
      }
      return g
    },
    line: () => g.v.dialogue.current?.text,
    toLast() { while (g.v.dialogue.canForward) g.do({ type: 'dialogueForward' }); return g },
    /** The last line queued (after listen() the dialogue has ended, so nothing is current). */
    last: () => g.s.dialogue.lines.at(-1)?.text,
    said: () => g.s.dialogue.lines.map(l => l.text),
    ev: (name: string) => g.do({ type: 'event', name }),
    draft: (puzzleId: string, draft: unknown) => g.do({ type: 'draft', puzzleId, draft }),
    submit: (puzzleId: string) => g.do({ type: 'submit', puzzleId }),
    order: (...order: (string | null)[]) => g.draft('9.1', { ...(g.v.puzzle!.draft as Drafts['layer-stack']), order }).submit('9.1'),
    /** Press Turn / Flip on a layer: e.g. pose('EARTH', 'turn', 'turn'). */
    pose(layer: string, ...moves: ('turn' | 'flip')[]) { for (const m of moves) g.ev(`p.9.1.${m}:${layer}`); return g },
    stack: () => g.v.puzzle!.context.stack!,
    calls: () => g.v.puzzle!.context.calls!,
    /** Pick a caller's answer and a journal card on the 'prove' step. */
    prove: (question: string, caller: string, card: string) => g.draft('9.2', { ...(g.v.puzzle!.draft as Drafts['caller-check']), answer: { question, caller }, card }),
    askAll: () => { for (const q of ['badge', 'project', 'dec18', 'message']) g.ev(`p.9.2.ask:${q}`); return g.listen() },
    /** Continue on a held puzzle, then close its cards. */
    onward(id: string) { return g.listen().submit(id).do({ type: 'acknowledgeRewards' }) },
  }
  return g
}
const toCompass = (flags: string[] = []) => play(flags).listen().do({ type: 'choose', optionId: 'in' }).listen().do({ type: 'useItem', id: 'compass' })
const to92 = (flags: string[] = []) => toCompass(flags).pose('EARTH', 'turn', 'turn').pose('TIME', 'turn', 'turn').order('LIFE', 'EARTH', 'TIME').onward('9.1')

describe('chapter 9 engine', () => {
  it('starts in the cabin with the safe card, the cards 9.2 checks against, and the folded key in the journal', () => {
    const g = play().listen().do({ type: 'choose', optionId: 'in' })
    expect(g.v.scene.hotspots.map(h => h.id)).toEqual(['tv', 'window', 'program'])
    expect(g.v.journal.evidence.map(e => e.id)).toEqual(['ev.card', 'ev.calendar', 'ev.deleted', 'ev.note', 'ev.deepstar', 'ev.doorlog', 'ev.power', 'ev.air',
      'ev.earth', 'ev.time', 'ev.life', 'ev.integration', 'ev.key'])
    expect(g.line()).toBe("The Compass is in your Items. I'm ready when you are.")
    expect(g.v.journal.items[0].opens).toBe(true)
    g.listen().do({ type: 'tapHotspot', id: 'tv' })
    expect(g.line()).toBe('Good morning, Agent Z. Have you changed your mind about the records?')
  })

  it('9.1 is one page: the card, the dotted square, every layer turns, and one Check tests the order first', () => {
    const g = toCompass()
    expect(g.v.puzzle?.context.stage).toBe('build')
    expect(g.line()).toBe('THREE CRYSTALS DETECTED. ALIGN THE LAYERS.')
    expect(g.v.puzzle?.submit).toMatchObject({ label: 'Check', enabled: false, note: 'Put a layer in every slot first.' })
    expect(g.stack().clue).toEqual({ title: "Dr. Orion's card", text: 'When all three are home, the third goes before the first. The other two keep their order.', found: ['EARTH', 'TIME', 'LIFE'] })
    expect(Object.keys(g.stack().target!)).toHaveLength(12)
    expect(g.stack()).toMatchObject({ movable: ['EARTH', 'TIME', 'LIFE'], canFlip: false, misses: null, checklist: null })
    // Every layer turns, before or after it is placed; nothing flips
    g.pose('LIFE', 'turn').pose('EARTH', 'flip')
    expect((g.v.puzzle!.draft as Drafts['layer-stack']).poses).toMatchObject({ LIFE: { turn: 1, flip: false }, EARTH: { turn: 0, flip: false } })
    g.pose('LIFE', 'turn', 'turn', 'turn')
    // A wrong order: the order line, every time, with red squares on the stack as placed
    for (const wrong of [['EARTH', 'TIME', 'LIFE'], ['TIME', 'EARTH', 'LIFE']]) {
      g.order(...wrong)
      expect(g.line()).toBe('ORDER INCORRECT.')
      expect(g.listen().said()).toContain("Read Dr. Orion's card again. Which crystal did you find third? Where does the card say it goes?")
      expect(g.v.puzzle?.context.rejected).toBe(true)
      expect(g.stack().misses!.length).toBeGreaterThan(0)
    }
    // Moving a layer to another slot clears the marks
    g.draft('9.1', { ...(g.v.puzzle!.draft as Drafts['layer-stack']), order: ['LIFE', 'EARTH', 'TIME'] })
    expect(g.stack()).toMatchObject({ misses: null, checklist: null })
    // Right order, layers not turned yet: the loop line, every time
    g.submit('9.1')
    expect(g.line()).toBe("Not yet. The red squares don't match the dotted line. Turn the layers and try again.")
    const misses = g.stack().misses!
    expect(misses.length).toBeGreaterThan(0)
    expect(g.stack().checklist).toEqual([{ id: 'match', text: p91.miss!.bad, count: misses.length }])
    // A turn clears the marks until the next Check
    g.pose('EARTH', 'turn')
    expect(g.stack()).toMatchObject({ misses: null, checklist: null })
    g.pose('EARTH', 'turn').submit('9.1')
    expect(g.line()).toBe("Not yet. The red squares don't match the dotted line. Turn the layers and try again.")
    g.pose('TIME', 'turn', 'turn').submit('9.1')
    expect(g.line()).toBe('ALIGNMENT COMPLETE. FULL CONTROL UNLOCKED.')
    expect(g.v.puzzle?.context).toMatchObject({ stage: 'done', recap: p91.recap })
    expect(g.stack()).toMatchObject({ movable: [], misses: [], checklist: [{ id: 'match', text: p91.miss!.ok, count: null }] })
    // Nothing moves once solved
    g.pose('TIME', 'turn')
    expect((g.v.puzzle!.draft as Drafts['layer-stack']).poses.TIME).toEqual(p91.solution.poses.TIME)
    // Continue, the card, then straight into the private channel
    g.listen()
    expect(g.last()).toBe('Wait. Two calls are coming in on the private channel. At the same time.')
    g.submit('9.1')
    expect(g.v.rewardCards.map(c => c.title)).toEqual(['Crystal order'])
    g.do({ type: 'acknowledgeRewards' })
    expect(g.v.puzzle?.puzzle.id).toBe('9.2')
    expect(g.line()).toBe('Two callers, and both say they are Dr. Orion.')
  })

  it('9.1: the whole stack turned as one also works', () => {
    const g = toCompass().pose('LIFE', 'turn').pose('EARTH', 'turn', 'turn', 'turn').pose('TIME', 'turn', 'turn', 'turn').order('LIFE', 'EARTH', 'TIME')
    expect(g.line()).toBe('ALIGNMENT COMPLETE. FULL CONTROL UNLOCKED.')
  })

  it('9.1 left and reopened keeps the order, the turns and the marks', () => {
    const g = toCompass().pose('EARTH', 'turn').order('LIFE', 'EARTH', 'TIME')
    const misses = g.stack().misses
    g.do({ type: 'back' }).listen().do({ type: 'useItem', id: 'compass' })
    expect(g.stack().slots).toEqual(['LIFE', 'EARTH', 'TIME'])
    expect((g.v.puzzle!.draft as Drafts['layer-stack']).poses.EARTH).toEqual({ turn: 1, flip: false })
    expect(g.stack().misses).toEqual(misses)
  })

  it('9.2: four questions, then an answer and the card that proves it; both wrong reasons', () => {
    const g = to92()
    expect(g.v.puzzle?.context.stage).toBe('ask')
    expect(g.calls()).toEqual({ asked: [], proving: false, cards: [] })
    g.listen().ev('p.9.2.ask:badge')
    expect(g.line()).toBe('What number was on your badge?')
    expect(g.listen().said().slice(-4)).toEqual(['What number was on your badge?', 'My badge number is six. It says Team Lead.',
      "Six. It says Team Lead, but everyone just calls me Orion.", 'They both know that one.'])
    // Asking the same question again: the same answers, no new comment
    g.ev('p.9.2.ask:badge').listen()
    expect(g.last()).toBe("Six. It says Team Lead, but everyone just calls me Orion.")
    // Picks are ignored before every question is asked
    g.prove('dec18', 'caller1', 'ev.doorlog')
    expect((g.v.puzzle!.draft as Drafts['caller-check']).answer).toBeNull()
    g.ev('p.9.2.ask:dec18').listen()
    expect(g.last()).toBe('Different answers! Only one of them can be true. What do your records say?')
    g.ev('p.9.2.ask:message').listen()
    expect(g.last()).toBe('Different answers again. Remember the desk plaque: trust only records you can check twice.')
    expect(g.v.puzzle?.context.stage).toBe('ask')
    g.ev('p.9.2.ask:project').listen()
    expect(g.said().slice(-2)).toEqual(["Same answer again. But facts like that are in Dr. Orion's files. Anyone who read them would know.",
      'Now tap an answer that our records prove wrong. Then pick the card from your journal that proves it.'])
    expect(g.v.puzzle?.context.stage).toBe('prove')
    expect(g.calls()).toMatchObject({ asked: ['badge', 'dec18', 'message', 'project'], proving: true })
    expect(g.calls().cards.map(c => c.id)).toEqual(g.v.journal.evidence.map(e => e.id))
    expect(g.v.puzzle?.submit).toMatchObject({ label: 'Check', enabled: false, note: 'Tap an answer, then pick a card.' })
    // Questions can still be asked again
    g.ev('p.9.2.ask:badge').listen()
    expect(g.last()).toBe("Six. It says Team Lead, but everyone just calls me Orion.")
    // A true answer, whatever the card
    g.prove('dec18', 'caller2', 'ev.calendar').submit('9.2')
    expect(g.line()).toBe("That answer matches our records. Look for one that doesn't.")
    g.listen().prove('badge', 'caller1', 'ev.doorlog').submit('9.2')
    expect(g.line()).toBe("That answer matches our records. Look for one that doesn't.")
    // A false answer with a card that does not prove it (the changed record agrees with Caller 1)
    g.listen().prove('dec18', 'caller1', 'ev.deepstar').submit('9.2')
    expect(g.line()).toBe('Read that card again. Does it really say something different from that answer?')
    g.listen().prove('message', 'caller1', 'ev.doorlog').submit('9.2')
    expect(g.line()).toBe('Read that card again. Does it really say something different from that answer?')
    // A card not in the journal is not taken
    g.listen().prove('message', 'caller1', 'ev.verified')
    expect((g.v.puzzle!.draft as Drafts['caller-check']).card).toBeNull()
    g.prove('dec18', 'caller1', 'ev.doorlog').submit('9.2')
    expect(g.line()).toBe('Our records prove Caller 1 wrong. So Caller 2 is the real Dr. Orion!')
    expect(g.v.puzzle?.context.stage).toBe('done')
  })

  it('9.2 left and reopened keeps the questions and the picks, and says the prove-step line', () => {
    const g = to92().listen().askAll().prove('message', 'caller1', 'ev.note')
    g.do({ type: 'back' }).listen().do({ type: 'useItem', id: 'compass' })
    expect(g.v.puzzle?.puzzle.id).toBe('9.2')
    expect(g.line()).toBe('Now tap an answer that our records prove wrong. Then pick the card from your journal that proves it.')
    expect(g.calls().asked).toHaveLength(4)
    expect(g.v.puzzle!.draft).toMatchObject({ answer: { question: 'message', caller: 'caller1' }, card: 'ev.note' })
    g.listen().submit('9.2')
    expect(g.line()).toBe('Our records prove Caller 1 wrong. So Caller 2 is the real Dr. Orion!')
  })

  it('the ending call plays in the cabin after 9.2, with the Chapter 2 guess, then the report', () => {
    const g = to92(['carry:guess:outside']).listen().askAll().prove('dec18', 'caller1', 'ev.calendar').submit('9.2').listen()
    expect(g.last()).toBe("You did exactly the right thing. You didn't trust a voice. You checked it against your records.")
    expect(g.v.puzzle?.submit).toMatchObject({ label: 'Continue', enabled: true })
    g.submit('9.2')
    expect(g.v.rewardCards.map(c => c.title)).toEqual(['Dr. Orion verified'])
    expect(g.v.milestone).toBeNull()
    g.do({ type: 'acknowledgeRewards' })
    expect(g.v.puzzle).toBeNull()
    expect(g.v.dialogue).toMatchObject({ fullScreen: true })
    expect(g.line()).toBe("I'm in DEEP STAR, the old research station under the sea near Cabo. I came down on December 18 to pause NAVIGATOR by hand.")
    expect(g.v.journal.evidence.map(e => e.id).slice(-3)).toEqual(['ev.verified', 'ev.audit', 'ev.plan'])
    expect(g.v.rewardCards).toEqual([])
    const said = g.said()
    const at = said.indexOf('Every hidden name is the same: NAVIGATOR.')
    expect(said[at + 1]).toBe("On Day 2 you guessed someone outside the team. Close. It wasn't a person at all.")
    expect(said.filter(t => t.startsWith('On Day 2'))).toHaveLength(1)
    expect(g.v.milestone).toBeNull()
    g.toLast()
    expect(g.line()).toBe('You heard him. Get some rest, Agent Z. Tomorrow, on the drive home, the storm arrives. Headquarters out.')
    expect(g.v.dialogue.opensReport).toBe(true)
    g.do({ type: 'dialogueEnded', lineId: g.v.dialogue.current!.id })
    expect(g.v.milestone).toMatchObject({ title: 'Mission 9 complete', nextMission: 'Tomorrow, on the drive home: the solar storm.', returnLabel: 'Back to the cabin' })
    expect(g.v.milestone!.evidence.map(e => e.title)).toEqual(['Dr. Orion verified', 'Full audit record', "NAVIGATOR's plan"])
    // Back in the cabin: NOVA's last next step, and the call does not play again
    g.do({ type: 'closeMilestone' })
    expect(g.line()).toBe('Tomorrow, the storm. Get some rest, Agent Z.')
    expect(g.s.dialogue.lines.some(l => l.beat === 'b.9.end')).toBe(false)
    g.listen()
    g.do({ type: 'tapHotspot', id: 'tv' })
    expect(g.line()).toBe("The relay screen is quiet. NAVIGATOR doesn't know about the private channel.")
  })

  it('without a Chapter 2 guess the ending has no guess line; leaving 9.2 early still plays the call', () => {
    const g = to92().listen().askAll().prove('message', 'caller1', 'ev.deleted').submit('9.2').listen().do({ type: 'back' })
    expect(g.v.rewardCards.map(c => c.title)).toEqual(['Dr. Orion verified'])
    g.do({ type: 'acknowledgeRewards' }).listen()
    expect(g.said().some(t => t.startsWith('On Day 2'))).toBe(false)
    expect(g.said()).toContain("Here's the part I couldn't tell anyone. My team built NAVIGATOR to help run power, travel and communication. It's very good at it.")
    expect(g.v.milestone?.title).toBe('Mission 9 complete')
  })

  it('carries the 2.2 guess from the Chapter 2 save; no Chapter 2 save gives no guess', async () => {
    const { createSession } = await import('../src/engine/session')
    const memory = (init: Record<string, string> = {}) => {
      const m = new Map(Object.entries(init))
      return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
    }
    const flags = (store: ReturnType<typeof memory>) => (JSON.parse(store.getItem('agent-z:ch09:save')!) as Save).flags.filter(f => f.startsWith('carry:'))
    for (const guess of ['team', 'outside', 'unsure']) {
      const store = memory({ 'agent-z:ch02:save': JSON.stringify({ choices: { '2.2:guess': guess } }) })
      createSession(ch, store)
      expect(flags(store)).toEqual([`carry:guess:${guess}`])
    }
    const none = memory(); createSession(ch, none)
    expect(flags(none)).toEqual([])
  })

  it('debug complete and parent skip reach the report without the call, with the ending evidence', () => {
    const done = completeChapter(ch)
    expect(done.evidence).toEqual(expect.arrayContaining(['ev.order', 'ev.verified', 'ev.audit', 'ev.plan']))
    expect(buildView(ch, done).milestone?.title).toBe('Mission 9 complete')
    expect(done.dialogue.lines.some(l => l.beat === 'b.9.end')).toBe(false)
    expect(revealAnswer(ch, '9.1')).toBe('Order, top first: LIFE, EARTH, TIME. Then from the start: LIFE turn 0 time(s); EARTH turn 2 time(s); TIME turn 2 time(s). Turning the whole stack the same way also works.')
    expect(revealAnswer(ch, '9.2')).toBe('Ask all 4 questions. Then tap Caller 1\'s answer to "Where did you go on December 18?" and pick one of: DEEP STAR door log, Wall calendar, DEEP STAR power, DEEP STAR air; or Caller 1\'s answer to "What did you write the night before you left?" and pick one of: Project log, Dr. Orion\'s note. Caller 2 is Dr. Orion.')
  })
})
