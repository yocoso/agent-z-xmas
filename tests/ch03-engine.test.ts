/**
 * Chapter 3 through the engine: the call, the port, 3.1 (clues, deck, boarding), the switch to the cabin, the relay
 * card, 3.2 (NOVA's guess, NAVIGATOR, the check, the three lines, NOVA's settings) and the chapter-end page.
 */
import { describe, expect, it } from 'vitest'
import raw from '../content/ch03/chapter.json'
import type { Chapter } from '../src/contracts/chapter'
import type { Action, Drafts } from '../src/contracts/view'
import { reduce, start } from '../src/engine/game'
import { completeChapter } from '../src/engine/parent'
import type { Save } from '../src/engine/save'
import { buildView } from '../src/engine/view'

const ch = raw as unknown as Chapter
/** Boarding day after 1:30, when the cabin button is unlocked. */
const AFTER = new Date('2026-12-21T14:00')
const BEFORE = new Date('2026-12-21T11:00')

function play() {
  let s: Save = reduce(ch, start(ch), { type: 'answerCall' }, AFTER)
  let now = AFTER
  const g = {
    get s() { return s },
    get v() { return buildView(ch, s, now) },
    at(t: Date) { now = t; return g },
    do(...as: Action[]) { for (const a of as) s = reduce(ch, s, a, now); return g },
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
    tap: (id: string) => g.do({ type: 'tapHotspot', id }),
    draft: (puzzleId: string, draft: unknown) => g.do({ type: 'draft', puzzleId, draft }),
    submit: (puzzleId: string) => g.do({ type: 'submit', puzzleId }),
  }
  return g
}
const lock = (code: string, deck: number | null = null): Drafts['clue-lock'] => ({ code, deck })
const map = (d: Partial<Drafts['signal-map']>): Drafts['signal-map'] =>
  ({ lighthouse: false, verify: null, placed: {}, picked: {}, settings: { share: true, act: true, sources: true }, ...d })

describe('chapter 3 engine', () => {
  it('starts at the port with the Compass in Items, ready to open', () => {
    const g = play().listen().do({ type: 'choose', optionId: 'in' })
    expect(g.line()).toBe('Hi! Look how big that ship is. Your Star Compass is blinking. Open it from your Items.')
    expect(g.v.scene.id).toBe('port')
    expect(g.v.scene.hotspots.map(h => h.id)).toEqual(['ship', 'deckplan', 'tag'])
    expect(g.v.topBar.itemsAlert).toBe(true)
    expect(g.v.journal.items[0]).toMatchObject({ id: 'compass', opens: true })
  })

  it('plays the whole chapter', () => {
    const g = play().listen().do({ type: 'choose', optionId: 'in' }).listen()

    // 3.1 opens from the Compass in Items
    g.do({ type: 'useItem', id: 'compass' })
    expect(g.v.puzzle?.puzzle.id).toBe('3.1')
    expect(g.line()).toBe('RELAY STATION ABOARD. LOCATION LOCKED.')
    expect(g.v.puzzle?.context.stage).toBe('code')
    // A wrong code marks each clue and NOVA names the first one it breaks (with the real sum)
    g.draft('3.1', lock('4448')).submit('3.1')
    expect(g.v.puzzle?.context.clueMarks).toEqual([true, false, false])
    expect(g.line()).toBe('Your digits add up to 20, not 23.')
    expect(g.v.puzzle?.context.rejected).toBe(true)
    g.draft('3.1', lock('5666')).submit('3.1')
    expect(g.v.puzzle?.context.clueMarks).toEqual([true, true, false])
    expect(g.line()).toBe('Look at the odd digits. There should be just one, and it goes third.')
    g.draft('3.1', lock('1234')).submit('3.1')
    expect(g.line()).toBe('How many digits are the same? We need three.')
    // Changing the dials clears the marks
    g.draft('3.1', lock('1235'))
    expect(g.v.puzzle?.context.clueMarks).toBeUndefined()
    g.draft('3.1', lock('6656')).submit('3.1')
    expect(g.line()).toMatch(/^6656\. That's a cabin number!/)
    expect(g.v.puzzle?.context.stage).toBe('deck')
    expect(g.v.puzzle?.submit.label).toBe('This deck')
    g.draft('3.1', lock('6656', 9)).submit('3.1')
    expect(g.line()).toBe("That's deck 9. Look at the first digit of the cabin number.")
    g.draft('3.1', lock('6656', 6)).submit('3.1')
    expect(g.line()).toMatch(/^Deck 6!/)
    expect(g.v.puzzle?.context.stage).toBe('board')
    expect(g.v.puzzle?.submit).toEqual({ label: "We're in the cabin", enabled: true })
    expect((g.v.puzzle!.puzzle as unknown as { board: { reminder: string } }).board.reminder).toMatch(/Only then press the button/)

    // The child goes off to board; back at the port the tag now has the cabin
    g.do({ type: 'back' })
    expect(g.line()).toBe('Board the ship with your family, then lead the way to cabin 6656 on deck 6.')
    g.listen().tap('tag')
    expect(g.v.closeup?.lines).toEqual(['Cabin 6656 · Deck 6'])
    g.do({ type: 'back' }).listen()
    // Reopening on board: HQ welcomes them
    g.do({ type: 'useItem', id: 'compass' })
    expect(g.line()).toBe('Welcome aboard, Agent Z. Stay with your family, and lead the way to deck 6.')
    // Before 1:30 the cabin button is locked (and the engine refuses it too)
    g.at(BEFORE)
    expect(g.v.puzzle?.submit).toEqual({ label: "We're in the cabin", enabled: false })
    expect(g.v.puzzle?.context.waitUntil).toBe('2026-12-21T13:30')
    g.submit('3.1')
    expect(g.s.solved).not.toContain('3.1')
    expect(g.line()).toBe("Not yet! Press the button once we're inside the cabin.")
    g.at(AFTER)
    expect(g.v.puzzle?.context.waitUntil).toBeUndefined()
    g.submit('3.1')
    expect(g.s.solved).toContain('3.1')
    expect(g.line()).toBe('RELAY STATION FOUND.')
    // The scene is now the cabin; the Compass no longer offers Open
    expect(g.v.scene.id).toBe('cabin')
    expect(g.v.scene.hotspots.map(h => h.id)).toEqual(['drawer', 'tv', 'window', 'towel'])
    expect(g.v.topBar.itemsAlert).toBeUndefined()
    g.listen().do({ type: 'acknowledgeRewards' })

    // The TV needs the card; the card is in the drawer
    g.tap('tv')
    expect(g.line()).toBe('The screen says it needs a card.')
    expect(g.v.puzzle).toBeNull()
    g.listen().tap('drawer')
    expect(g.v.closeup?.take?.label).toBe('Take the card')
    g.do({ type: 'takeFromCloseup' })
    expect(g.s.items).toContain('relaycard')
    g.do({ type: 'acknowledgeRewards' }).do({ type: 'back' }).listen()

    // 3.2: connect; NOVA explains the signals and that she has no ship positions
    g.tap('tv')
    expect(g.v.puzzle?.puzzle.id).toBe('3.2')
    expect(g.v.puzzle?.context.stage).toBe('connect')
    g.do({ type: 'event', name: 'p.3.2.insert' })
    expect(g.lines()).toEqual([
      'RELAY ONLINE. 3 SIGNALS RECORDED LAST NIGHT. SOURCE LOCATIONS UNKNOWN.',
      'Three signals, and our route has three stops! If we find where they came from, the Compass can follow them.',
      'The relay only knows which way each signal came from. To find where, we need to know where the ship was when each one arrived.',
      "But I don't have last night's ship positions. Hmm…",
    ])
    expect(g.v.puzzle?.context.stage).toBe('wait')
    const sm = () => g.v.puzzle!.context.signalMap!
    // The pop-up timer starts only once nothing is being said
    expect(sm().quiet).toBeUndefined()
    expect(sm().log).toBeNull()
    g.listen()
    expect(sm().quiet).toBe(true)
    // Continue on the pop-up: NAVIGATOR comes in with the log
    g.do({ type: 'event', name: 'p.3.2.answer' })
    expect(g.lines()).toEqual([
      "Hello, Agent Z. I am NAVIGATOR, the central system of Dr. Orion's project. I noticed your new relay connection.",
      "You need the ship's positions from last night. Here they are. You can check them against the ship's daily program.",
      "NAVIGATOR? That's the AI from Dr. Orion's files! Let's check its log before we use it. Find the lighthouse first.",
    ])
    expect(g.v.dialogue.current?.speaker).toBe('NAVIGATOR')
    expect(g.v.puzzle?.context.stage).toBe('verify')
    expect(sm().log).toEqual({ s20: [2, 6], s22: [2, 4], s00: [3, 2] })
    expect(sm().program).toContain('22:00 · Passing the lighthouse')

    // Check the log: the lighthouse first, then the answer
    g.listen().draft('3.2', map({ verify: 'yes' }))
    expect(g.v.puzzle?.submit.enabled).toBe(false)
    g.draft('3.2', map({ lighthouse: true, verify: 'no' })).submit('3.2')
    expect(g.line()).toBe('Look again. Where is the lighthouse, and where does the log put the ship at 22:00?')
    g.draft('3.2', map({ lighthouse: true, verify: 'yes' })).submit('3.2')
    expect(g.line()).toMatch(/^The lighthouse matches/)
    expect(g.v.puzzle?.context.stage).toBe('trace')
    expect(sm().current).toBe('s20')

    // Trace: a wrong place, then the right one; a wrong point, then the right one
    const base = { lighthouse: true, verify: 'yes' }
    g.listen().draft('3.2', map({ ...base, placed: { s20: [3, 3] } }))
    expect(g.line()).toBe("That's not where the log says the ship was at 20:00.")
    expect(sm().traces).toEqual([])
    g.draft('3.2', map({ ...base, placed: { s20: [2, 6] } }))
    // The ship is right, but no line is drawn: the player follows the arrow alone
    expect(sm().shipOk).toBe(true)
    expect(sm().traces).toEqual([])
    g.draft('3.2', map({ ...base, placed: { s20: [2, 6] }, picked: { s20: 'C' } }))
    expect(g.line()).toBe("That's not where the arrow leads. Start at the ship and follow the arrow one square at a time.")
    g.draft('3.2', map({ ...base, placed: { s20: [2, 6] }, picked: { s20: 'B' } }))
    expect(sm().found).toEqual(['s20'])
    // Once found, its line is drawn as a check
    expect(sm().traces).toHaveLength(1)
    expect(sm().traces[0]).toMatchObject({ signal: 's20', hit: 'B' })
    expect(sm().shipOk).toBeUndefined()
    expect(sm().current).toBe('s22')
    const done = { placed: { s20: [2, 6], s22: [2, 4], s00: [3, 2] } as Record<string, [number, number]>, picked: { s20: 'B', s22: 'A', s00: 'F' } }
    g.draft('3.2', map({ ...base, ...done }))
    expect(g.lines()).toEqual([
      'Three signals, three different places on the coast: B, A and F.',
      'NOVA and I could share everything automatically. It would be faster.',
      "That's your call, Agent Z. You're in charge of NOVA. Decide what NOVA is allowed to do.",
    ])
    expect(g.v.puzzle?.context.stage).toBe('settings')
    expect(g.v.puzzle?.submit).toEqual({ label: 'Save', enabled: true })

    // Settings are kept for Chapter 8
    g.draft('3.2', map({ ...base, ...done, settings: { share: false, act: false, sources: true } })).submit('3.2')
    expect(g.s.solved).toContain('3.2')
    expect(JSON.parse(g.s.choices['3.2:settings'])).toEqual({ share: false, act: false, sources: true })
    expect(g.line()).toMatch(/^Those three points match Dr\. Orion's old coastal research stations/)

    // Chapter end after the last lines, back to the cabin
    expect(g.v.milestone).toBeNull()
    g.listen()
    expect(g.v.milestone).toMatchObject({ title: 'Mission 3 complete', returnLabel: 'Back to the cabin' })
    expect(g.v.milestone?.evidence.map(e => e.title)).toEqual(["NAVIGATOR's ship log", 'Three signal sources', "NAVIGATOR's facility list"])
    // NAVIGATOR's claim is kept in the journal (Chapters 5–6 check it against DEEP STAR)
    expect(g.v.journal.evidence.find(e => e.id === 'ev.facilities')?.text).toMatch(/Underwater stations: none\./)
    g.do({ type: 'closeMilestone' })
    expect(g.line()).toBe("The relay is on. Tomorrow, let's find out what those signals are.")
  })

  it('drops the opening lines still queued when the code is solved at once', () => {
    const g = play().listen().do({ type: 'choose', optionId: 'in' }).listen().do({ type: 'useItem', id: 'compass' })
    // Solve before "Three clues and four dials" has played
    expect(g.line()).toBe('RELAY STATION ABOARD. LOCATION LOCKED.')
    g.draft('3.1', lock('6656')).submit('3.1')
    expect(g.line()).toMatch(/^6656\. That's a cabin number!/)
    g.listen()
    expect(g.s.dialogue.lines.map(l => l.text)).not.toContain("Three clues and four dials. Let's find the four digits.")
  })

  it('never shows a recap before the puzzle is solved', () => {
    const g = play().listen().do({ type: 'choose', optionId: 'in' }).listen().do({ type: 'useItem', id: 'compass' })
    for (const p of ch.puzzles) expect(JSON.stringify(g.v)).not.toContain(p.recap!)
  })

  it('debug "complete chapter" gives a finished Chapter 3 in the cabin', () => {
    const s = completeChapter(ch)
    expect(s.solved.sort()).toEqual(['3.1', '3.2'])
    expect(buildView(ch, s).milestone?.title).toBe('Mission 3 complete')
    expect(buildView(ch, s).scene.id).toBe('cabin')
  })
})
