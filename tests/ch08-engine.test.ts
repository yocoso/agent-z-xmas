/**
 * Chapter 8 through the engine: the call, the cabin, 8.1 (the Day 3 send queue, cards, the board, ending the talk),
 * 8.2 (opposite faces, possible cubes, turning the key) and the chapter end. Also: Chapter 3's switch carried over.
 */
import { describe, expect, it } from 'vitest'
import raw from '../content/ch08/chapter.json'
import type { Chapter } from '../src/contracts/chapter'
import type { Action, Drafts } from '../src/contracts/view'
import { reduce, start } from '../src/engine/game'
import { completeChapter, revealAnswer } from '../src/engine/parent'
import type { Save } from '../src/engine/save'
import { buildView } from '../src/engine/view'

const ch = raw as unknown as Chapter

function play(flags: string[] = []) {
  let s: Save = reduce(ch, { ...start(ch), flags }, { type: 'answerCall' })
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
    toLast() { while (g.v.dialogue.canForward) g.do({ type: 'dialogueForward' }); return g },
    line: () => g.v.dialogue.current?.text,
    /** One line on: a card shows Agent Z's words first, then the reply. */
    fwd() { g.do({ type: 'dialogueForward' }); return g },
    card: (id: string) => g.do({ type: 'event', name: `p.8.1.card:${id}` }),
    /** The four questions, each listened to the end (offers appear only after them). */
    asks() { for (const id of ['why', 'sure', 'proof', 'approve']) g.card(id).listen(); return g },
    /** Step 2: pick an offer and press Confirm offer. */
    offer(id: string) { return g.draft('8.1', { ...(g.v.puzzle!.draft as Drafts['negotiation']), pick: id }).submit('8.1') },
    draft: (puzzleId: string, draft: unknown) => g.do({ type: 'draft', puzzleId, draft }),
    submit: (puzzleId: string) => g.do({ type: 'submit', puzzleId }),
    talk: () => g.v.puzzle!.context.talk!,
    key: () => g.v.puzzle!.draft as Drafts['cube-key'],
  }
  return g
}
const toTalk = (flags: string[] = []) => play(flags).listen().do({ type: 'choose', optionId: 'in' }).listen().do({ type: 'tapHotspot', id: 'tv' })

describe('chapter 8 engine', () => {
  it('starts in the cabin with the crystals and the plan in the journal', () => {
    const g = play().listen().do({ type: 'choose', optionId: 'in' })
    expect(g.v.scene.hotspots.map(h => h.id)).toEqual(['tv', 'window', 'program'])
    expect(g.v.journal.evidence.map(e => e.id)).toEqual(['ev.earth', 'ev.time', 'ev.life', 'ev.integration'])
    expect(g.line()).toBe("NAVIGATOR is waiting on the relay screen. Tap the TV when you're ready.")
    // The Compass key waits for the talk
    expect(g.v.journal.items[0].opens).toBeUndefined()
  })

  it('with Day 3 sharing on, the summary offer is already picked after the questions, and can be changed', () => {
    const g = toTalk(['carry:share'])
    expect(g.line()).toBe('Good morning, Agent Z. The solar storm forecast is getting worse, and I need to be ready for it.')
    // Nothing is asked at the opening
    expect(g.listen().v.dialogue.choices).toEqual([])
    expect(g.talk().step).toBe('ask')
    g.card('why').listen().card('sure').listen().card('proof').listen().card('approve').toLast()
    expect(g.line()).toBe("Once it's sent, NAVIGATOR keeps it, and we can't take it back. Keep my pick or choose something else, then press Confirm.")
    const said = g.s.dialogue.lines.map(l => l.text)
    expect(said).toContain("Before you pick, there's something you should know. On Day 3 you let me share our data with NAVIGATOR automatically, so I've already picked the summary of our notes for you.")
    expect(said).toContain('It has the clues we found and the places we went, from Day 1 until today. The crystal records are not in it.')
    expect(said).not.toContain("That's all four questions. Look at what NAVIGATOR told us, then pick one thing to offer and press Confirm.")
    expect(g.v.dialogue.choices).toEqual([])
    // The offer step with the summary picked; nothing is sent yet
    expect(g.talk()).toMatchObject({ step: 'offer', given: [] })
    expect((g.v.puzzle!.draft as Drafts['negotiation']).pick).toBe('summary')
    expect(g.v.puzzle?.submit).toMatchObject({ label: 'Confirm offer', enabled: true })
    // Changing the pick is allowed
    g.offer('readonly')
    expect(g.line()).toBe("You can look at the records here, but you can't copy them.")
    expect(g.talk()).toMatchObject({ step: 'end', given: [] })
    expect(g.s.evidence).not.toContain('ev.air')
  })

  it('keeps the cards hidden until the opening reaches its last line, and not again once a card is played', () => {
    const g = toTalk()
    expect(g.talk().briefing).toBe(true)
    g.toLast()
    expect(g.line()).toBe("You don't have to decide yet. Ask NAVIGATOR your questions first. Pick a card.")
    expect(g.talk().briefing).toBe(false)
    g.card('why').listen().do({ type: 'back' }).listen().do({ type: 'tapHotspot', id: 'tv' })
    expect(g.line()).toBe('Good morning, Agent Z. The solar storm forecast is getting worse, and I need to be ready for it.')
    expect(g.talk().briefing).toBe(false)
  })

  it('with Day 3 sharing off, nothing is picked: NOVA says to pick an offer', () => {
    const g = toTalk().listen().asks()
    expect(g.s.dialogue.lines.at(-1)?.text).toBe("That's all four questions. Look at what NAVIGATOR told us, then pick one thing to offer and press Confirm.")
    expect((g.v.puzzle!.draft as Drafts['negotiation']).pick).toBeUndefined()
    expect(g.v.puzzle?.submit).toMatchObject({ label: 'Confirm offer', enabled: false })
  })

  it('answers every card, fills the board, and ends the talk with a line for the clues found', () => {
    const g = toTalk().listen()
    expect(g.v.puzzle?.context.stage).toBe('talk')
    expect(g.talk().answers).toEqual({ why: null, sure: null, approve: null })
    g.card('why')
    expect(g.line()).toBe('What will you do with the records?')
    expect(g.fwd().line()).toMatch(/^I'll connect them to my own systems/)
    // A question can be asked again: the same answer
    g.listen().card('why')
    expect(g.fwd().line()).toMatch(/^I'll connect them to my own systems/)
    // Offers and the end card are not shown yet, so they do nothing
    const before = g.listen().s
    expect(g.card('all').card('end').s).toBe(before)
    g.card('sure').listen().card('approve')
    expect(g.fwd().line()).toBe("In an emergency, I don't need anyone's approval.")
    g.listen()
    expect(g.talk().answers).toEqual({ why: 'To connect them to its own systems.', sure: "It won't say.", approve: "Nobody. It says it doesn't need approval." })
    expect(g.talk().step).toBe('ask')
    g.card('proof')
    expect(g.talk().learned.map(l => l.title)).toEqual(['DEEP STAR power'])
    expect(g.talk().step).toBe('offer')
    g.toLast()
    expect(g.line()).toBe("That's all four questions. Look at what NAVIGATOR told us, then pick one thing to offer and press Confirm.")
    // Step 2: questions are put away; an offer is picked, then confirmed with the bottom button
    const asked = g.s
    expect(g.card('why').card('end').s).toBe(asked)
    expect(g.v.puzzle?.context.stage).toBe('offer')
    expect(g.v.puzzle?.submit).toMatchObject({ label: 'Confirm offer', enabled: false, note: 'Pick one offer first.' })
    g.draft('8.1', { ...(g.v.puzzle!.draft as Drafts['negotiation']), pick: 'all' })
    expect(g.v.puzzle?.submit).toMatchObject({ label: 'Confirm offer', enabled: true })
    g.offer('summary')
    expect(g.line()).toBe("I'll share a summary of our notes, but not the crystal records.")
    expect(g.fwd().line()).toBe("A summary is a start. Here's something in return: DEEP STAR's air system is set for one person.")
    g.toLast()
    expect(g.line()).toBe("That was our offer. Check the board, then end the talk when you're ready.")
    expect(g.talk().step).toBe('end')
    expect(g.v.puzzle?.context.stage).toBe('talk')
    expect(g.talk().learned.map(l => l.id)).toEqual(['ev.power', 'ev.air'])
    expect(g.talk().given).toEqual(['A summary of our notes'])
    // Only one offer
    const offered = g.s
    expect(g.card('readonly').s).toBe(offered)
    g.card('end')
    expect(g.line()).toBe("That's all for now. Goodbye, NAVIGATOR.")
    expect(g.fwd().line()).toBe("Goodbye, Agent Z. I'll be here if you change your mind.")
    expect(g.fwd().line()).toBe('We found out two things about DEEP STAR, and the crystal records stayed here.')
    expect(g.s.solved).toContain('8.1')
    // Held on the board until NOVA's last line, then Continue shows the request card and goes back to the cabin
    expect(g.v.puzzle?.context.stage).toBe('done')
    expect(g.v.puzzle?.submit).toMatchObject({ label: 'Continue', enabled: false })
    g.toLast().submit('8.1')
    expect(g.v.rewardCards.map(c => c.title)).toEqual(["NAVIGATOR's request"])
    g.do({ type: 'acknowledgeRewards' })
    expect(g.v.puzzle).toBeNull()
    expect(g.v.journal.items[0].opens).toBe(true)
  })

  it('ends with fewer clues as well: there is no wrong ending', () => {
    const h = toTalk().listen().asks().offer('readonly').listen().card('end').fwd().fwd()
    expect(h.line()).toBe('We found out one thing about DEEP STAR, and the crystal records stayed here.')
    expect(h.s.solved).toContain('8.1')
    // Sending everything is blocked by the Compass; the talk still goes on to the end card
    const b = toTalk().listen().asks().offer('all')
    expect(b.fwd().line()).toBe('BLOCKED. CRYSTAL RECORDS MUST NOT LEAVE THIS DEVICE.')
    expect(b.listen().talk().step).toBe('end')
    expect(b.talk().given).toEqual([])
  })

  it('folds the key: pairs, possible cubes, then turning to EARTH on top and TIME in front', () => {
    const g = toTalk().listen().asks().offer('readonly').listen().card('end').toLast().submit('8.1').do({ type: 'acknowledgeRewards' }).listen()
    g.do({ type: 'useItem', id: 'compass' })
    expect(g.line()).toBe('CRYSTALS LOCKED. FOLD THE KEY TO UNLOCK THEM.')
    expect(g.v.puzzle?.context.stage).toBe('pairs')
    expect(g.v.puzzle?.submit).toMatchObject({ label: 'Check pairs', enabled: false, note: 'Pair up all six faces first.' })
    const k = () => g.key()
    // NOVA's worked example is already in the draft
    expect(k().pairs).toEqual([['EARTH', 'LIFE']])
    g.listen().draft('8.2', { ...k(), pairs: [['EARTH', 'LIFE'], ['TIME', 'MOON'], ['SUN', 'STAR']] }).submit('8.2')
    expect(g.line()).toBe('Not quite. One of your pairs touches when the cube is folded. Look again.')
    g.listen().draft('8.2', { ...k(), pairs: [['EARTH', 'LIFE'], ['TIME', 'STAR'], ['SUN', 'MOON']] }).submit('8.2')
    expect(g.line()).toBe('OPPOSITE FACES CONFIRMED.')
    expect(g.v.puzzle?.context.stage).toBe('views')
    g.listen().draft('8.2', { ...k(), views: ['a', 'b'] }).submit('8.2')
    expect(g.line()).toMatch(/^One of your picks shows two faces that are opposite/)
    g.listen().draft('8.2', { ...k(), views: ['a'] }).submit('8.2')
    expect(g.line()).toBe("There's another one that works. Look again.")
    g.listen().draft('8.2', { ...k(), views: ['a', 'c'] }).submit('8.2')
    expect(g.line()).toBe('VIEWS CONFIRMED.')
    expect(g.v.puzzle?.context.stage).toBe('turn')
    expect(g.v.puzzle?.submit.label).toBe('Lock the key')
    // Turning is done by the engine; the start (SUN on top) is wrong
    g.listen().submit('8.2')
    expect(g.line()).toBe('ORIENTATION INCORRECT. CHECK THE TOP AND THE FRONT.')
    // From the start, EARTH is on the left: turn right brings it to the front, roll up takes it to the top
    g.listen().do({ type: 'event', name: 'p.8.2.roll:right' })
    expect(k().cube.front).toBe('EARTH')
    g.do({ type: 'event', name: 'p.8.2.roll:up' })
    expect(k().cube.top).toBe('EARTH')
    // Then turn until TIME is at the front
    for (let i = 0; i < 4 && k().cube.front !== 'TIME'; i++) g.do({ type: 'event', name: 'p.8.2.roll:left' })
    expect(k().cube).toMatchObject({ top: 'EARTH', front: 'TIME', right: 'SUN' })
    // Leaving keeps the turned cube
    g.do({ type: 'back' }).listen().do({ type: 'useItem', id: 'compass' }).listen()
    expect(k().cube).toMatchObject({ top: 'EARTH', front: 'TIME' })
    g.submit('8.2')
    expect(g.s.solved).toContain('8.2')
    expect(g.line()).toBe('KEY ACCEPTED. CRYSTALS UNLOCKED.')
    expect(g.v.puzzle?.submit.label).toBe('See the mission report')
    g.toLast().submit('8.2')
    expect(g.v.rewardCards.map(c => c.title)).toEqual(['Folded key'])
    g.do({ type: 'acknowledgeRewards' })
    expect(g.v.milestone).toMatchObject({ title: 'Mission 8 complete', returnLabel: 'Back to the cabin' })
  })

  it('carries Chapter 3\'s share switch into a new Chapter 8 save', async () => {
    const { createSession } = await import('../src/engine/session')
    const memory = (init: Record<string, string> = {}) => {
      const m = new Map(Object.entries(init))
      return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
    }
    const ch3 = (share: boolean) => JSON.stringify({ choices: { '3.2:settings': JSON.stringify({ share, act: false, sources: true }) } })
    const flags = (store: ReturnType<typeof memory>) => (JSON.parse(store.getItem('agent-z:ch08:save')!) as Save).flags
    const on = memory({ 'agent-z:ch03:save': ch3(true) }); createSession(ch, on)
    expect(flags(on)).toContain('carry:share')
    const off = memory({ 'agent-z:ch03:save': ch3(false) }); createSession(ch, off)
    expect(flags(off)).not.toContain('carry:share')
    // Chapter 3 not played on this device: the Day 3 default (Yes)
    const none = memory(); createSession(ch, none)
    expect(flags(none)).toContain('carry:share')
  })

  it('debug "complete chapter" and the parent answers work for Chapter 8', () => {
    const s = completeChapter(ch)
    expect(s.solved.sort()).toEqual(['8.1', '8.2'])
    expect(buildView(ch, s).milestone?.title).toBe('Mission 8 complete')
    expect(revealAnswer(ch, '8.2')).toMatch(/EARTH is on top and TIME is at the front/)
  })
})
