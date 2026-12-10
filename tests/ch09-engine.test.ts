/**
 * Chapter 9 through the engine: the call, 9.1 (order, the top two layers, TIME; the checklist), 9.2 (questions, the
 * challenge, the key, both wrong answers), the ending call with the Chapter 2 guess, and the chapter-end page.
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
    pick: (symbol: string | null, caller: string | null) => g.draft('9.2', { ...(g.v.puzzle!.draft as Drafts['caller-check']), symbol, caller }),
    /** Continue on a held puzzle, then close its cards. */
    onward(id: string) { return g.listen().submit(id).do({ type: 'acknowledgeRewards' }) },
  }
  return g
}
const toCompass = (flags: string[] = []) => play(flags).listen().do({ type: 'choose', optionId: 'in' }).listen().do({ type: 'useItem', id: 'compass' })
const to92 = (flags: string[] = []) => toCompass(flags).order('LIFE', 'EARTH', 'TIME').pose('EARTH', 'turn', 'turn').submit('9.1').pose('TIME', 'turn').submit('9.1').onward('9.1')

describe('chapter 9 engine', () => {
  it('starts in the cabin with the safe card and the folded key in the journal', () => {
    const g = play().listen().do({ type: 'choose', optionId: 'in' })
    expect(g.v.scene.hotspots.map(h => h.id)).toEqual(['tv', 'window', 'program'])
    expect(g.v.journal.evidence.map(e => e.id)).toEqual(['ev.card', 'ev.earth', 'ev.time', 'ev.life', 'ev.integration', 'ev.key'])
    expect(g.line()).toBe("The Compass is in your Items. I'm ready when you are.")
    expect(g.v.journal.items[0].opens).toBe(true)
    g.listen().do({ type: 'tapHotspot', id: 'tv' })
    expect(g.line()).toBe('Good morning, Agent Z. Have you changed your mind about the records?')
  })

  it('9.1 step 1: the order, with a line for every wrong order', () => {
    const g = toCompass()
    expect(g.v.puzzle?.context.stage).toBe('order')
    expect(g.line()).toBe('THREE CRYSTALS DETECTED. ALIGN THE LAYERS.')
    expect(g.v.puzzle?.submit).toMatchObject({ label: 'Check order', enabled: false, note: 'Put a layer in every slot first.' })
    // The stack draws every layer, and nothing can be turned yet
    expect(Object.keys(g.stack().cells).sort()).toEqual(['EARTH', 'LIFE', 'TIME'])
    expect(g.stack().movable).toEqual([])
    // Dr. Orion's card is on the screen, with the order the crystals were found in
    expect(g.stack().clue).toEqual({ title: "Dr. Orion's card", text: 'When all three are home, the third goes before the first. The other two keep their order.', found: ['EARTH', 'TIME', 'LIFE'] })
    g.pose('LIFE', 'turn')
    expect((g.v.puzzle!.draft as Drafts['layer-stack']).poses.LIFE).toEqual({ turn: 0, flip: false })
    for (const wrong of [['EARTH', 'TIME', 'LIFE'], ['TIME', 'EARTH', 'LIFE']]) {
      g.order(...wrong)
      expect(g.line()).toBe('ORDER INCORRECT.')
      // A wrong order answers at once (the rest of the opening follows)
      expect(g.listen().said()).toContain("Read Dr. Orion's card again. Which crystal did you find third? Where does the card say it goes?")
      expect(g.v.puzzle?.context.rejected).toBe(true)
    }
    g.order('LIFE', 'EARTH', 'TIME')
    expect(g.line()).toBe('ORDER ACCEPTED: LIFE, EARTH, TIME.')
    expect(g.v.puzzle?.context.stage).toBe('pair')
    expect(g.stack()).toMatchObject({ slots: ['LIFE', 'EARTH', 'TIME'], movable: ['EARTH'], checklist: null })
    expect(g.stack().clue).toBeNull()
    // The order cannot be changed once accepted
    g.draft('9.1', { order: ['TIME', 'LIFE', 'EARTH'], pick: null, poses: {}, checked: null })
    expect(g.stack().slots).toEqual(['LIFE', 'EARTH', 'TIME'])
  })

  it('9.1 step 2 and 3: Check marks the squares off the dotted line; only EARTH, then only TIME, turns', () => {
    const g = toCompass().order('LIFE', 'EARTH', 'TIME')
    const loop = g.stack().target!
    expect(Object.keys(loop)).toHaveLength(12)
    expect(g.stack()).toMatchObject({ canFlip: false, misses: null, checklist: null })
    // LIFE stays put, nothing flips, and TIME waits for step 3
    g.pose('LIFE', 'turn').pose('EARTH', 'flip').pose('TIME', 'turn')
    expect((g.v.puzzle!.draft as Drafts['layer-stack']).poses).toEqual({ LIFE: { turn: 0, flip: false }, EARTH: { turn: 0, flip: false }, TIME: { turn: 0, flip: false } })
    g.submit('9.1')
    expect(g.line()).toBe("Not yet. The red squares don't match the dotted line. Turn EARTH and try again.")
    const misses = g.stack().misses!
    expect(misses.length).toBeGreaterThan(0)
    expect(g.stack().checklist).toEqual([{ id: 'match', text: p91.miss!.bad, count: misses.length }])
    // A turn clears the marks until the next Check
    g.pose('EARTH', 'turn')
    expect(g.stack()).toMatchObject({ misses: null, checklist: null })
    g.pose('EARTH', 'turn').submit('9.1')
    expect(g.line()).toBe('TOP LAYERS ALIGNED.')
    expect(g.listen().last()).toBe('Now TIME goes underneath. Turn TIME until its blue lines fill in the rest of the dotted line.')
    expect(g.stack()).toMatchObject({ movable: ['TIME'], checklist: null, misses: null })
    expect(g.stack().target).toEqual(loop)
    // The top two are locked now
    g.pose('EARTH', 'turn').pose('LIFE', 'turn')
    expect((g.v.puzzle!.draft as Drafts['layer-stack']).poses).toMatchObject({ EARTH: p91.solution.poses.EARTH, LIFE: { turn: 0, flip: false } })
    g.submit('9.1')
    expect(g.line()).toBe("Still not a loop. The red squares don't match the dotted line. Turn TIME and try again.")
    expect(g.stack().misses!.length).toBeGreaterThan(0)
    g.pose('TIME', 'turn').submit('9.1')
    expect(g.line()).toBe('ALIGNMENT COMPLETE. FULL CONTROL UNLOCKED.')
    expect(g.v.puzzle?.context).toMatchObject({ stage: 'done', recap: p91.recap })
    expect(g.stack()).toMatchObject({ misses: [], checklist: [{ id: 'match', text: p91.miss!.ok, count: null }] })
    // Continue, the card, then straight into the private channel
    g.listen()
    expect(g.last()).toBe('Wait. Two calls are coming in on the private channel. At the same time.')
    g.submit('9.1')
    expect(g.v.rewardCards.map(c => c.title)).toEqual(['Crystal order'])
    g.do({ type: 'acknowledgeRewards' })
    expect(g.v.puzzle?.puzzle.id).toBe('9.2')
    expect(g.line()).toBe('Two callers, and both say they are Dr. Orion.')
  })

  it('9.1 reopened on a later step says that step again, and keeps the poses and the marks', () => {
    const g = toCompass().order('LIFE', 'EARTH', 'TIME').pose('EARTH', 'turn').submit('9.1')
    const misses = g.stack().misses
    g.do({ type: 'back' }).listen().do({ type: 'useItem', id: 'compass' })
    expect(g.line()).toBe('Now just the top two. The dotted line shows the loop. Turn EARTH until its green lines sit on the dotted line, then press Check.')
    expect((g.v.puzzle!.draft as Drafts['layer-stack']).poses.EARTH).toEqual({ turn: 1, flip: false })
    expect(g.stack().misses).toEqual(misses)
  })

  it('9.2: questions, the challenge after two, wrong symbol and wrong caller, then Caller 2', () => {
    const g = to92()
    expect(g.v.puzzle?.context.stage).toBe('ask')
    expect(g.calls()).toEqual({ asked: [], canChallenge: false, challenged: false })
    g.ev('p.9.2.challenge')
    expect(g.calls().challenged).toBe(false)
    g.listen().ev('p.9.2.ask:badge')
    expect(g.line()).toBe('What number was on your badge?')
    expect(g.listen().said().slice(-4)).toEqual(['What number was on your badge?', 'My badge number is six. It says Team Lead.',
      "Six. It says Team Lead, but everyone just calls me Orion.", 'They both got it right.'])
    // Asking the same question again: the same answers, no new comment
    g.ev('p.9.2.ask:badge').listen()
    expect(g.last()).toBe("Six. It says Team Lead, but everyone just calls me Orion.")
    g.ev('p.9.2.ask:card').listen()
    expect(g.last()).toBe('The Compass can make a brand-new question. Only someone holding the same key could answer it.')
    expect(g.calls()).toEqual({ asked: ['badge', 'card'], canChallenge: true, challenged: false })
    expect(g.v.puzzle?.submit.enabled).toBe(false)
    g.ev('p.9.2.challenge')
    expect(g.line()).toBe('Compass, make a new challenge.')
    expect(g.listen().last()).toBe('Two different answers. Your folded key is right here. Turn it and see which one is true.')
    expect(g.v.puzzle?.context.stage).toBe('challenge')
    expect(g.calls()).toMatchObject({ canChallenge: false, challenged: true })
    // Questions are over
    g.ev('p.9.2.ask:project')
    expect(g.calls().asked).toEqual(['badge', 'card'])
    // The key starts where 8.2 locked it and turns
    const key = () => (g.v.puzzle!.draft as Drafts['caller-check']).cube
    expect(key()).toMatchObject({ top: 'EARTH', front: 'TIME', right: 'SUN' })
    g.ev('p.9.2.roll:up')
    expect(key().top).toBe('TIME')
    expect(g.v.puzzle?.submit).toMatchObject({ label: 'Check', enabled: false, note: 'Pick a symbol and a caller.' })
    g.pick('SUN', 'caller1').submit('9.2')
    expect(g.line()).toBe('RESPONSE DOES NOT MATCH THE KEY.')
    expect(g.listen().last()).toBe('Check your key again. Get the top right first, then the front.')
    g.pick('SUN', 'caller1').submit('9.2')
    expect(g.line()).toBe('RESPONSE DOES NOT MATCH THE KEY.')
    g.pick('TIME', 'caller1').submit('9.2')
    expect(g.line()).toBe('Your key says TIME. Which caller said TIME?')
    // Picking does not change the key
    expect(key().top).toBe('TIME')
    g.pick('TIME', 'caller2').submit('9.2')
    expect(g.line()).toBe('RESPONSE MATCHES. CALLER 2 VERIFIED.')
    expect(g.v.puzzle?.context.stage).toBe('done')
  })

  it('the ending call plays in the cabin after 9.2, with the Chapter 2 guess, then the report', () => {
    const g = to92(['carry:guess:outside']).listen().ev('p.9.2.ask:badge').ev('p.9.2.ask:card').ev('p.9.2.challenge').listen()
      .pick('TIME', 'caller2').submit('9.2').listen()
    expect(g.last()).toBe('You did exactly the right thing, Agent Z. Knowing facts about someone is not the same as being them.')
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
    const g = to92().listen().ev('p.9.2.ask:badge').ev('p.9.2.ask:card').ev('p.9.2.challenge').listen()
      .pick('TIME', 'caller2').submit('9.2').listen().do({ type: 'back' })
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
    expect(revealAnswer(ch, '9.1')).toBe('Order, top first: LIFE, EARTH, TIME. Then from the start: LIFE turn 0 time(s); EARTH turn 2 time(s); TIME turn 1 time(s).')
    expect(revealAnswer(ch, '9.2')).toBe('Ask any 2 questions, then ask the Compass for a new challenge. Turn the key: MOON on top and LIFE at the front shows TIME on the right. Pick TIME and Caller 2.')
  })
})
