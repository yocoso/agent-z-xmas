import { describe, expect, it } from 'vitest'
import raw from '../content/ch01/chapter.json'
import type { Chapter } from '../src/contracts/chapter'
import type { Action, ViewModel } from '../src/contracts/view'
import { reduce, start } from '../src/engine/game'
import type { Save } from '../src/engine/save'
import { buildView } from '../src/engine/view'

const ch = raw as unknown as Chapter

/** Small driver: applies actions, keeps every view, and lets tests read the latest one. */
function play() {
  let save: Save = reduce(ch, start(ch), { type: 'answerCall' })
  const views: ViewModel[] = [buildView(ch, save)]
  const api = {
    get save() { return save },
    get view() { return views.at(-1)! },
    views,
    do(...actions: Action[]) {
      for (const a of actions) { save = reduce(ch, save, a); views.push(buildView(ch, save)) }
      return api
    },
    /** Play out every queued line, as the UI would after each line's audio ends. */
    listen() {
      for (let i = 0; i < 200; i++) {
        const cur = api.view.dialogue.current
        if (!cur || api.view.dialogue.choices.length) break
        const before = save
        api.do({ type: 'dialogueEnded', lineId: cur.id })
        if (save === before) break
      }
      return api
    },
    tap: (id: string) => api.do({ type: 'tapHotspot', id }).listen(),
    draft: (puzzleId: string, draft: unknown) => api.do({ type: 'draft', puzzleId, draft }),
    submit: (puzzleId: string) => api.do({ type: 'submit', puzzleId }).listen(),
    event: (name: string) => api.do({ type: 'event', name }).listen(),
    choose: (optionId: string) => api.do({ type: 'choose', optionId }).listen(),
    spoken: () => api.save.dialogue.lines.map(l => l.text),
  }
  return api
}

/** Plays the opening call and the office search up to the summary being available. */
function throughOffice() {
  const g = play()
  g.listen().choose('in')
  for (const id of ['photo']) g.tap(id)
  g.do({ type: 'flipCloseup' }).listen().do({ type: 'closeCloseup' })
  for (const id of ['calendar', 'plaque', 'coffee', 'bookshelf', 'radio']) g.tap(id)
  return g
}

describe('chapter 1 engine: full playthrough', () => {
  it('reaches the milestone by playing every puzzle in order', () => {
    const g = throughOffice()
    expect(g.view.scene.hotspots.find(h => h.id === 'summary')!.status).toBe('available')

    // 1.1
    g.tap('summary')
    expect(g.view.puzzle?.puzzle.id).toBe('1.1')
    g.draft('1.1', { s1: 'record', s2: 'guess', s3: 'record', s4: 'record', s5: 'guess', s6: 'record' }).submit('1.1')
    expect(g.save.solved).toContain('1.1')
    expect(g.view.puzzle).toBeNull()

    // 1.2 → 1.3 in the same screen
    g.tap('computer').draft('1.2', { code: '5281', marks: {}, positions: {} }).submit('1.2')
    expect(g.view.puzzle?.puzzle.id).toBe('1.3')
    expect(g.view.puzzle?.context.stage).toBe('challenge')
    g.event('puzzle.idle:1.3:30')
    expect(g.view.dialogue.choices.map(c => c.id)).toEqual(['accept', 'check', 'newest'])
    g.choose('check')
    expect(g.view.puzzle?.context.stage).toBe('evidence')
    g.draft('1.3', { challenge: 'check', slots: ['ev.photo', 'ev.calendar'], greyed: [], pick: null }).event('p.1.3.verify')
    expect(g.view.puzzle?.context.stage).toBe('filter')
    g.draft('1.3', { challenge: 'check', slots: ['ev.photo', 'ev.calendar'], greyed: ['P-14'], pick: 'P-12' }).submit('1.3')
    expect(g.save.evidence).toEqual(expect.arrayContaining(['ev.roster', 'ev.deleted']))
    expect(g.view.puzzle).toBeNull()
    const status = (id: string) => g.view.scene.hotspots.find(h => h.id === id)!.status
    expect([status('computer'), status('wallscreen'), status('safe')]).toEqual(['done', 'available', 'available'])

    // 1.4 → 1.5, then the binder
    g.tap('wallscreen').draft('1.4', ['dock', 'hub', 'workshop', 'hub', 'comms', 'control', 'exit']).submit('1.4')
    expect(g.view.puzzle?.puzzle.id).toBe('1.5')
    g.draft('1.5', ['B', 'D', 'E', 'A', 'C']).submit('1.5')
    expect(g.view.puzzle).toBeNull()
    g.tap('bookshelf')
    expect(g.save.items).not.toContain('binder')
    expect(g.view.closeup?.take?.label).toBe('Take the binder')
    expect(g.view.closeup?.grid?.[0]).toEqual(['A', 'B', 'C', 'D', 'E'])
    g.do({ type: 'takeFromCloseup' })
    expect(g.save.items).toContain('binder')
    expect(g.view.closeup?.take).toBeUndefined()
    expect(g.view.journal.items.map(i => i.id)).toContain('binder')
    g.do({ type: 'acknowledgeRewards' }, { type: 'closeCloseup' })

    // 1.6
    g.tap('safe').draft('1.6', '6294').submit('1.6')
    expect(g.save.items).toContain('compass')
    expect(g.view.rewardCards.map(c => c.title)).toEqual(expect.arrayContaining(['Brass instrument', "Dr. Orion's card"]))
    g.do({ type: 'acknowledgeRewards' })

    // 1.7 → 1.8 → 1.9
    g.tap('radio').draft('1.7', 89.7).submit('1.7')
    expect(g.view.puzzle?.puzzle.id).toBe('1.8')
    g.draft('1.8', ['15', '33', '14', '15', '11', '51', '34', '45', '42']).submit('1.8')
    expect(g.view.puzzle?.puzzle.id).toBe('1.9')
    expect(g.view.puzzle?.context.carried).toEqual(['15', '33', '14', '15', '11', '51', '34', '45', '42'])
    g.draft('1.9', { letters: [...'ENDEAVOUR'], followUp: null }).submit('1.9')
    expect(g.view.puzzle?.context.stage).toBe('followUp')
    g.draft('1.9', { letters: [...'ENDEAVOUR'], followUp: 'csc' }).submit('1.9')

    expect(g.save.solved).toHaveLength(9)
    expect(g.view.milestone?.title).toBe('Mission 1 complete')
    expect(g.view.milestone?.nextMission).toMatch(/California Science Center/)
    expect(g.view.milestone?.evidence.every(e => e.text)).toBe(true)
    // Back to the office: the page closes for good and NOVA says the office is done
    g.do({ type: 'closeMilestone' })
    expect(g.view.milestone).toBeNull()
    expect(g.view.dialogue.current?.text).toBe("We've solved everything in this office. Great work, Agent Z.")
    g.do({ type: 'tapHotspot', id: 'radio' })
    expect(g.view.review?.items.map(i => i.puzzleId)).toEqual(['1.7', '1.8', '1.9'])
    // From the mission list: the report opens again
    g.do({ type: 'back' }, { type: 'openMilestone' })
    expect(g.view.milestone?.title).toBe('Mission 1 complete')
  })

  it('keeps the journal available on every screen, with the photo back once flipped', () => {
    const g = throughOffice()
    const photo = g.view.journal.evidence.find(e => e.id === 'ev.photo')!
    expect(photo.text).toMatch(/Year one of our new project/)
    g.tap('summary')
    expect(g.view.journal.evidence.map(e => e.id)).toEqual(expect.arrayContaining(['ev.photo', 'ev.calendar', 'ev.coffee']))
  })

  it('never puts answers into any view', () => {
    const g = throughOffice()
    g.tap('summary')
    for (const v of g.views) expect(JSON.stringify(v)).not.toMatch(/"solution"|"hints"|"bucketOf"/)
  })
})

describe('chapter 1 engine: dialogue', () => {
  it('rings first and says nothing until the call is answered', () => {
    const ringing = buildView(ch, start(ch))
    expect(ringing.incomingCall).toEqual({ caller: 'Headquarters', greeting: 'Agent Z, do you copy?' })
    expect(ringing.dialogue.current).toBeNull()
    const answered = buildView(ch, reduce(ch, start(ch), { type: 'answerCall' }))
    expect(answered.incomingCall).toBeNull()
    expect(answered.dialogue.current?.text).toBe('Agent Z, this is Headquarters. We have a case for you.')
    expect(answered.dialogue.index).toBe(1)
  })

  it('opens full screen with the I\'m in choice, then hands over to NOVA in the office', () => {
    const g = play().listen()
    expect(g.view.dialogue.fullScreen).toBe(true)
    expect(g.view.dialogue.choices.map(c => c.id)).toEqual(['in'])
    g.choose('in')
    expect(g.spoken()).toContain("Okay, Agent Z. This is Dr. Orion's office, exactly the way he left it.")
    expect(g.view.dialogue.fullScreen).toBe(false)
  })

  it('does not advance while the player is looking back, and jumps to new lines when they arrive', () => {
    const g = play().listen().choose('in')
    g.do({ type: 'dialogueBack' })
    expect(g.view.dialogue.browsing).toBe(true)
    const browsingLine = g.view.dialogue.current!
    g.do({ type: 'dialogueEnded', lineId: browsingLine.id })
    expect(g.view.dialogue.current!.id).toBe(browsingLine.id)
    g.do({ type: 'tapHotspot', id: 'coffee' })
    expect(g.view.dialogue.browsing).toBe(false)
    expect(g.view.dialogue.current!.text).toBe('Still half full. He really did leave in a hurry.')
  })

  it('answers a check right away, even in the middle of the puzzle intro', () => {
    const g = throughOffice().tap('summary')
    g.draft('1.1', { s1: 'record', s2: 'guess', s3: 'record', s4: 'record', s5: 'guess', s6: 'record' }).submit('1.1')
    g.do({ type: 'tapHotspot', id: 'computer' })
    expect(g.view.dialogue.current!.text).toMatch(/^The computer wants a four-digit password/)
    // Wrong PIN while NOVA is still on her first intro line: the failure line plays now
    g.do({ type: 'draft', puzzleId: '1.2', draft: { code: '1234', marks: {}, positions: {} } }, { type: 'submit', puzzleId: '1.2' })
    expect(g.view.dialogue.current!.text).toMatch(/^Close\./)
    expect(g.view.puzzle!.context.rejected).toBe(true)
    g.do({ type: 'draft', puzzleId: '1.2', draft: { code: '1234', marks: { 0: 'out' }, positions: {} } })
    expect(g.view.puzzle!.context.rejected).toBe(true)
    g.do({ type: 'draft', puzzleId: '1.2', draft: { code: '123', marks: {}, positions: {} } })
    expect(g.view.puzzle!.context.rejected).toBeUndefined()
    // Right PIN: the rest of the 1.2 intro is dropped and the solved line comes next
    g.do({ type: 'draft', puzzleId: '1.2', draft: { code: '5281', marks: {}, positions: {} } }, { type: 'submit', puzzleId: '1.2' })
    expect(g.view.dialogue.current!.text).toMatch(/^We're in!/)
    const upcoming = g.save.dialogue.lines.slice(g.save.dialogue.index).map(l => l.text)
    expect(upcoming.some(t => t.startsWith('For each try'))).toBe(false)
  })

  it('replays a screen\'s lines on every visit and drops the unplayed lines of the screen left behind', () => {
    const g = throughOffice().tap('summary')
    g.draft('1.1', { s1: 'record', s2: 'guess', s3: 'record', s4: 'record', s5: 'guess', s6: 'record' }).submit('1.1')
    g.do({ type: 'tapHotspot', id: 'computer' })
    expect(g.view.dialogue.current!.text).toMatch(/^The computer wants a four-digit password/)
    // Leave halfway through the intro: back in the room NOVA says what is next, not the rest of the intro
    g.do({ type: 'back' })
    expect(g.view.dialogue.current!.text).toBe('Next: the computer wants its password.')
    expect(g.save.dialogue.lines.some(l => l.text.startsWith('For each try'))).toBe(false)
    // Come back: the intro plays again from the start, and the draft is kept
    g.do({ type: 'tapHotspot', id: 'computer' }, { type: 'draft', puzzleId: '1.2', draft: { code: '52', marks: { 0: 'out' }, positions: {} } })
    g.do({ type: 'back' }, { type: 'tapHotspot', id: 'computer' })
    expect(g.view.dialogue.current!.text).toMatch(/^The computer wants a four-digit password/)
    expect((g.view.puzzle!.draft as { code: string }).code).toBe('52')
    // Close-ups say their line every time too
    g.do({ type: 'back' }).tap('coffee').do({ type: 'closeCloseup' }).do({ type: 'tapHotspot', id: 'coffee' })
    expect(g.view.dialogue.current!.text).toBe('Still half full. He really did leave in a hurry.')
  })

  it('recaps solved puzzles when a finished object is tapped, then says what is next', () => {
    const g = throughOffice().tap('summary')
    g.draft('1.1', { s1: 'record', s2: 'guess', s3: 'record', s4: 'record', s5: 'guess', s6: 'record' }).submit('1.1')
    g.tap('computer').draft('1.2', { code: '5281', marks: {}, positions: {} }).submit('1.2')
    g.do({ type: 'event', name: 'puzzle.idle:1.3:30' }).listen().choose('check')
    g.draft('1.3', { challenge: 'check', slots: ['ev.photo', 'ev.calendar'], greyed: [], pick: null }).event('p.1.3.verify')
    g.draft('1.3', { challenge: 'check', slots: ['ev.photo', 'ev.calendar'], greyed: ['P-14'], pick: 'P-12' }).submit('1.3')
    expect(g.view.review).toBeNull()
    g.do({ type: 'tapHotspot', id: 'computer' })
    expect(g.view.puzzle).toBeNull()
    expect(g.view.review!.items.map(i => i.puzzleId)).toEqual(['1.2', '1.3'])
    expect(g.view.review!.items[0].recap).toBe('Password: 5281.')
    expect(g.view.dialogue.current!.text).toBe("We already solved this one. Here's what we found.")
    g.do({ type: 'dialogueEnded', lineId: g.view.dialogue.current!.id })
    expect(g.view.dialogue.current!.text).toBe("The wall screen is on. Let's find that deleted message.")
    g.do({ type: 'back' })
    expect(g.view.review).toBeNull()
  })

  it('never shows a recap for a puzzle that is not solved', () => {
    const g = play().listen().choose('in')
    for (const pz of ch.puzzles) expect(JSON.stringify(g.view)).not.toContain(pz.recap!)
  })

  it('gives three hints at most, tagged by level', () => {
    const g = throughOffice().tap('summary')
    g.do({ type: 'hint' })
    expect(g.view.dialogue.hintLevel).toBe(1)
    g.listen().do({ type: 'hint' }).listen().do({ type: 'hint' })
    expect(g.save.hintsUsed['1.1']).toBe(3)
    expect(g.view.bottomBar.hint).toBe(false)
    const before = g.save
    g.do({ type: 'hint' })
    expect(g.save).toBe(before)
  })

})

describe('chapter 1 engine: branches', () => {
  function toFolders() {
    const g = throughOffice().tap('summary')
    g.draft('1.1', { s1: 'record', s2: 'guess', s3: 'record', s4: 'record', s5: 'guess', s6: 'record' }).submit('1.1')
    g.tap('computer').draft('1.2', { code: '5281', marks: {}, positions: {} }).submit('1.2')
    return g
  }

  it('1.3 NOVA guesses once per visit, from the timer or a folder tap', () => {
    const g = toFolders()
    g.do({ type: 'event', name: 'puzzle.idle:1.3:30' })
    expect(g.view.dialogue.current!.text).toMatch(/^Oh! I sorted them by date/)
    const lines = g.save.dialogue.lines.length
    g.do({ type: 'event', name: 'puzzle.idle:1.3:30' })
    expect(g.save.dialogue.lines.length).toBe(lines)
    // Leave and come back: the intro plays, and the guess can come again
    g.do({ type: 'back' }, { type: 'tapHotspot', id: 'computer' }, { type: 'event', name: 'puzzle.idle:1.3:30' })
    expect(g.view.dialogue.current!.text).toMatch(/^Oh! I sorted them by date/)
  })

  it('1.3 rejects an irrelevant card and asks about the unflipped photo', () => {
    const g = play().listen().choose('in')
    for (const id of ['photo', 'calendar', 'plaque', 'coffee', 'bookshelf', 'radio']) g.tap(id)
    g.do({ type: 'closeCloseup' }).tap('summary')
    g.draft('1.1', { s1: 'record', s2: 'guess', s3: 'record', s4: 'record', s5: 'guess', s6: 'record' }).submit('1.1')
    g.tap('computer').draft('1.2', { code: '5281', marks: {}, positions: {} }).submit('1.2')
    g.event('puzzle.idle:1.3:30').choose('check')
    g.draft('1.3', { challenge: 'check', slots: ['ev.coffee', 'ev.calendar'], greyed: [], pick: null }).event('p.1.3.verify')
    expect(g.spoken().at(-1)).toMatch(/doesn't tell us anything about a project/)
    g.draft('1.3', { challenge: 'check', slots: ['ev.photo', 'ev.calendar'], greyed: [], pick: null }).event('p.1.3.verify')
    expect(g.spoken().at(-1)).toMatch(/Was there anything else on this photo/)
    expect(g.view.puzzle?.context.stage).toBe('evidence')
  })

  it('1.3 asks about the photo first, then says to flip it on the next try', () => {
    const g = throughOffice().tap('summary')
    g.draft('1.1', { s1: 'record', s2: 'guess', s3: 'record', s4: 'record', s5: 'guess', s6: 'record' }).submit('1.1')
    g.tap('computer').draft('1.2', { code: '5281', marks: {}, positions: {} }).submit('1.2')
    // throughOffice flipped the photo; undo that for this test
    g.do({ type: 'event', name: 'puzzle.idle:1.3:30' }).listen().choose('check')
    const save = { ...g.save, flags: g.save.flags.filter(f => f !== 'photo.flipped') }
    let s = reduce(ch, save, { type: 'draft', puzzleId: '1.3', draft: { challenge: 'check', slots: ['ev.photo', 'ev.calendar'], greyed: [], pick: null } })
    s = reduce(ch, s, { type: 'event', name: 'p.1.3.verify' })
    expect(buildView(ch, s).dialogue.current!.text).toMatch(/Was there anything else on this photo\?$/)
    s = reduce(ch, s, { type: 'event', name: 'p.1.3.verify' })
    expect(buildView(ch, s).dialogue.current!.text).toBe("Photos sometimes have writing on the back. Let's go back to the office and flip it over.")
  })

  it('1.3 accept sends HQ\'s question and keeps the choice open', () => {
    const g = toFolders()
    g.event('puzzle.idle:1.3:30').choose('accept')
    expect(g.spoken()).toContain('Before we accept it: what evidence did you check?')
    expect(g.view.dialogue.choices.map(c => c.id)).toContain('check')
  })

  it('1.3 a wrong folder gets the matching question', () => {
    const g = toFolders()
    g.event('puzzle.idle:1.3:30').choose('check')
    g.draft('1.3', { challenge: 'check', slots: ['ev.photo', 'ev.calendar'], greyed: [], pick: null }).event('p.1.3.verify')
    g.draft('1.3', { challenge: 'check', slots: ['ev.photo', 'ev.calendar'], greyed: [], pick: 'P-15' }).submit('1.3')
    expect(g.spoken().at(-1)).toBe("Hmm. Are you sure that's Dr. Orion's project?")
    g.draft('1.3', { challenge: 'check', slots: ['ev.photo', 'ev.calendar'], greyed: [], pick: 'P-13' }).submit('1.3')
    expect(g.spoken().at(-1)).toBe('Is that one still running this year?')
  })

  it('1.6 notices the photo order', () => {
    const g = toFolders()
    g.event('puzzle.idle:1.3:30').choose('check')
    g.draft('1.3', { challenge: 'check', slots: ['ev.photo', 'ev.calendar'], greyed: [], pick: null }).event('p.1.3.verify')
    g.draft('1.3', { challenge: 'check', slots: ['ev.photo', 'ev.calendar'], greyed: [], pick: 'P-12' }).submit('1.3')
    g.tap('safe').draft('1.6', '4692').submit('1.6')
    expect(g.spoken().at(-1)).toMatch(/order they're standing in the photo/)
  })

  it('1.8 without the binder goes back to the office, and the radio opens 1.9 later', () => {
    const g = throughOffice().tap('summary')
    g.draft('1.1', { s1: 'record', s2: 'guess', s3: 'record', s4: 'record', s5: 'guess', s6: 'record' }).submit('1.1')
    g.tap('radio').draft('1.7', 89.7).submit('1.7')
    g.draft('1.8', ['15', '33', '14', '15', '11', '51', '34', '45', '42']).submit('1.8')
    expect(g.view.puzzle).toBeNull()
    expect(g.spoken().at(-1)).toMatch(/keep looking around the office/)
    g.tap('radio')
    expect(g.view.puzzle?.puzzle.id).toBe('1.9')
    expect(g.view.puzzle?.context.items).not.toContain('binder')
  })

  it('1.7 plays a station as soon as the dial reaches it, and never gives the network away while turning', () => {
    const g = throughOffice().tap('summary')
    g.draft('1.1', { s1: 'record', s2: 'guess', s3: 'record', s4: 'record', s5: 'guess', s6: 'record' }).submit('1.1')
    g.tap('radio').draft('1.7', 101.5).listen()
    expect(g.spoken()).toContain("That's just the music station.")
    expect(g.view.puzzle?.context.cue?.sound).toBe('music')
    g.draft('1.7', 92.3)
    expect(g.view.puzzle?.context.cue?.sound).toBe('weather')
    expect(g.view.dialogue.current?.text).toBe('…cloudy tonight, with a light wind from the west…')
    g.listen()
    // Every other frequency is static, with no line, including the answer
    const said = g.spoken().length
    g.draft('1.7', 89.7)
    expect(g.view.puzzle?.context.cue?.sound).toBe('static')
    g.draft('1.7', 95.0)
    expect(g.spoken().length).toBe(said)
    expect(g.view.dialogue.current).toBeNull()
    // Back to a station: it plays again
    g.draft('1.7', 92.3)
    expect(g.view.dialogue.current?.text).toBe('…cloudy tonight, with a light wind from the west…')
    g.listen().draft('1.7', 108.0)
    expect(g.view.dialogue.current?.text).toBe('Nothing. This radio stops at 108.0. Remember the clock?')
  })

  it('1.7 answers every wrong Tune in, with a special line for the ordinary stations', () => {
    const g = throughOffice().tap('summary')
    g.draft('1.1', { s1: 'record', s2: 'guess', s3: 'record', s4: 'record', s5: 'guess', s6: 'record' }).submit('1.1')
    g.tap('radio').draft('1.7', 95.0).listen()
    for (let i = 0; i < 2; i++) {
      g.do({ type: 'submit', puzzleId: '1.7' })
      expect(g.view.dialogue.current?.text).toBe('Static…')
      g.listen()
    }
    g.draft('1.7', 101.5).listen().do({ type: 'submit', puzzleId: '1.7' })
    expect(g.view.dialogue.current?.text).toBe("That's one of the ordinary stations. The research network won't be there.")
    expect(g.view.puzzle?.context.rejected).toBe(true)
  })

  it('1.2 says its failure line on every wrong PIN', () => {
    const g = throughOffice().tap('summary')
    g.draft('1.1', { s1: 'record', s2: 'guess', s3: 'record', s4: 'record', s5: 'guess', s6: 'record' }).submit('1.1')
    g.tap('computer')
    for (const code of ['1234', '5678']) {
      g.draft('1.2', { code, marks: {}, positions: {} }).do({ type: 'submit', puzzleId: '1.2' })
      expect(g.view.dialogue.current?.text).toMatch(/^Close\./)
      g.listen()
    }
  })

  it('never sends a recap or answer inside an open puzzle', () => {
    const g = throughOffice().tap('summary')
    for (const pz of ch.puzzles) expect(JSON.stringify(g.view)).not.toContain(pz.recap!)
  })

  it('back keeps drafts, and reopening resumes the same step', () => {
    const g = toFolders()
    g.event('puzzle.idle:1.3:30').choose('check')
    g.draft('1.3', { challenge: 'check', slots: ['ev.photo', null], greyed: [], pick: null }).do({ type: 'back' })
    expect(g.view.puzzle).toBeNull()
    g.tap('computer')
    expect(g.view.puzzle?.context.stage).toBe('evidence')
    expect(g.view.puzzle?.draft).toEqual({ challenge: 'check', slots: ['ev.photo', null], greyed: [], pick: null })
  })
})
