/**
 * Chapter 10 through the engine: the call, each puzzle with its wrong answers, what each puzzle leaves for the storm
 * night, the night's rounds and fixes, the debrief, the ending call and the chapter-end page.
 */
import { describe, expect, it } from 'vitest'
import raw from '../content/ch10/chapter.json'
import type { Chapter, SchedulePuzzle, TilingPuzzle } from '../src/contracts/chapter'
import type { Action, Drafts } from '../src/contracts/view'
import { reduce, start } from '../src/engine/game'
const sched = (raw as unknown as Chapter).puzzles.find(x => x.id === '10.4') as SchedulePuzzle
import { completeChapter, revealAnswer } from '../src/engine/parent'
import type { Save } from '../src/engine/save'
import { buildView } from '../src/engine/view'
import { jobProblems, laneOrder, packLane, turnInPlace } from '../src/engine/storm'

const ch = raw as unknown as Chapter

function play() {
  let s: Save = reduce(ch, start(ch), { type: 'answerCall' })
  const g = {
    get s() { return s },
    get v() { return buildView(ch, s) },
    do(...as: Action[]) { for (const a of as) s = reduce(ch, s, a); return g },
    listen() {
      for (let i = 0; i < 300; i++) {
        const cur = g.v.dialogue.current
        if (!cur || g.v.dialogue.choices.length) break
        const before = s
        g.do({ type: 'dialogueEnded', lineId: cur.id })
        if (s === before) break
      }
      return g
    },
    line: () => g.v.dialogue.current?.text,
    last: () => g.s.dialogue.lines.at(-1)?.text,
    ev: (name: string) => g.listen().do({ type: 'event', name }),
    draft: <T,>(f: (d: T) => T) => g.listen().do({ type: 'draft', puzzleId: g.v.puzzle!.puzzle.id, draft: f(g.v.puzzle!.draft as T) }),
    submit: () => g.do({ type: 'submit', puzzleId: g.v.puzzle!.puzzle.id }),
    /** Submit and return the first line said (the wrong-answer line, or the solve line). */
    try: () => g.listen().submit().line(),
    /** Continue, close the card, hear the story back in the car, then open the next puzzle from the Crisis board. */
    onward() {
      g.listen().submit().do({ type: 'acknowledgeRewards' })
      return g.v.puzzle || g.s.milestone ? g : g.listen().do({ type: 'tapHotspot', id: 'board' })
    },
    ctx: () => g.v.puzzle!.context,
  }
  return g
}
const SORTED: [string, string][] = [['flare', 'seen'], ['needles', 'seen'], ['arrive', 'forecast'], ['phones', 'forecast'], ['dec1', 'old'], ['strength', 'forecast']]
const sortAll = (g: ReturnType<typeof play>) => {
  for (const [card, bucket] of SORTED) g.draft<Drafts['forecast']>(d => ({ ...d, sort: { ...d.sort, [card]: bucket } }))
  return g.listen().submit().listen()
}
/** 10.1 'prepare': tap Do it now or Not now on one action. */
const decide = (g: ReturnType<typeof play>, id: string, choice: 'do' | 'skip') => g.draft<Drafts['forecast']>(d => ({
  ...d, picks: [...d.picks.filter(x => x !== id), ...(choice === 'do' ? [id] : [])], skip: [...d.skip.filter(x => x !== id), ...(choice === 'skip' ? [id] : [])],
}))
const ACTIONS = ['warn', 'battery', 'generators', 'sats', 'close', 'off', 'navigator']
const solveForecast = (g: ReturnType<typeof play>, picks = ['warn', 'battery', 'generators']) => {
  sortAll(g)
  for (const id of ACTIONS) decide(g, id, picks.includes(id) ? 'do' : 'skip')
  return g.listen().submit()
}
/** 10.2: tap one place (on the new list in 'spot', a switch in 'share'). */
const tapPlace = (g: ReturnType<typeof play>, id: string) => g.draft<Drafts['power-grid']>(d => g.ctx().stage === 'spot'
  ? { ...d, missed: d.missed.includes(id) ? d.missed.filter(x => x !== id) : [...d.missed, id] }
  : { ...d, on: d.on.includes(id) ? d.on.filter(x => x !== id) : [...d.on, id] })
const PLACE_ORDER = ['hospital', 'harbor', 'shelter', 'water', 'radio', 'lights', 'mall']
const solveGrid = (g: ReturnType<typeof play>, on = ['hospital', 'water', 'shelter', 'radio', 'harbor']) => {
  tapPlace(g, 'harbor'); tapPlace(g, 'water'); g.listen().submit().listen()
  // Each finished sharing step waits for Next
  for (const id of PLACE_ORDER.filter(x => on.includes(x))) { tapPlace(g, id); if (g.ctx().stepDone) g.ev('p.10.2.next').listen() }
  return g.listen().submit()
}
const LAYOUT: Drafts['tiling']['placed'] = {
  // ITJJJ / ITTTJ / IToTT / ISSTL / SSLLL (first cell, turn)
  I: { r: 0, c: 0, turn: 1 }, T1: { r: 0, c: 1, turn: 3 }, J: { r: 0, c: 2, turn: 3 }, T2: { r: 1, c: 3, turn: 3 }, S: { r: 3, c: 1, turn: 0 }, L: { r: 3, c: 4, turn: 3 },
}
const solveTiles = (g: ReturnType<typeof play>) => g.draft<Drafts['tiling']>(d => ({ ...d, placed: LAYOUT })).submit()
const solveSchedule = (g: ReturnType<typeof play>, extra: Record<string, number | null> = {}) => g
  .draft<Drafts['schedule']>(d => ({ ...d, starts: { ...d.starts, trees: null, 'harbor-gen': 15, ...extra } })).submit()
const solveCover = (g: ReturnType<typeof play>, sites = ['B', 'C', 'G', 'K']) => g.draft<Drafts['coverage']>(() => ({ sites })).submit()
const solveViews = (g: ReturnType<typeof play>, heights = [[1, 0, 2], [0, 3, 1], [1, 1, 0]]) => g.draft<Drafts['views']>(() => ({ heights })).submit()
const RULES = { goal: 'safe', warn: 'alone', switch: 'ask', log: 'never', more: 'ask', sure: 'say', end: 'over', pause: 'yes' }
const RULE_ORDER = ['goal', 'warn', 'switch', 'log', 'more', 'sure', 'end', 'pause']
/** 10.7: the code, then each rule in turn: pick, test, Next rule (the last test solves). */
const solveOverride = (g: ReturnType<typeof play>, rules: Record<string, string> = RULES) => {
  g.draft<Drafts['override']>(d => ({ ...d, code: '134387' })).submit().listen().ev('p.10.7.next')
  for (const r of RULE_ORDER) {
    g.draft<Drafts['override']>(d => ({ ...d, settings: { ...d.settings, [r]: rules[r] } })).submit()
    if (r !== 'pause') g.listen().submit()
  }
  return g
}
const toBoard = () => play().listen().do({ type: 'choose', optionId: 'in' }).listen().do({ type: 'tapHotspot', id: 'board' })
function toNight(o: { grid?: string[]; cover?: string[]; picks?: string[]; rules?: Record<string, string> } = {}) {
  const g = toBoard()
  solveForecast(g, o.picks).onward(); solveGrid(g, o.grid).onward(); solveTiles(g).onward(); solveSchedule(g).onward()
  solveCover(g, o.cover).onward(); solveViews(g).onward(); solveOverride(g, o.rules).onward()
  return g
}
const night = (g: ReturnType<typeof play>, ...picks: string[]) => {
  for (const pick of picks) g.ev('p.10.8.next').ev(`p.10.8.pick:${pick}`)
  return g
}

describe('chapter 10 engine', () => {
  it('starts in the car with the Compass and the cards the code needs', () => {
    const g = play().listen().do({ type: 'choose', optionId: 'in' })
    expect(g.v.scene.hotspots.map(h => h.id)).toEqual(['board', 'window'])
    expect(g.v.journal.evidence.map(e => e.id)).toEqual(['ev.flight', 'ev.order', 'ev.plan'])
    g.listen().do({ type: 'tapHotspot', id: 'board' })
    expect(g.v.puzzle?.puzzle.id).toBe('10.1')
  })

  it('between puzzles: back in the car, the story moves on and the clock runs down', () => {
    const g = toBoard()
    expect(g.v.topBar.clock).toEqual({ time: '11:00', text: 'NAVIGATOR takes control at 18:00 · 7\u00a0h left' })
    solveForecast(g).listen().submit().do({ type: 'acknowledgeRewards' })
    expect(g.v.puzzle).toBeNull()
    expect(g.line()).toBe('Agent Z, a nurse from the hospital just called us.')
    expect(g.v.scene.hotspots.find(h => h.id === 'board')?.attention).toBe(true)
    // The board says which task is new, so each new task looks different
    expect(g.v.scene.hotspots.find(h => h.id === 'board')?.task).toEqual({ id: '10.2', title: 'Emergency Power Grid', n: 2, total: 8 })
    expect(g.v.topBar.clock?.time).toBe('11:20')
    g.listen().do({ type: 'tapHotspot', id: 'board' })
    expect(g.v.puzzle?.puzzle.id).toBe('10.2')
    solveGrid(g).listen().submit().do({ type: 'acknowledgeRewards' })
    expect(g.line()).toBe('WARNING. NAVIGATOR HAS CHANGED ITS PLAN.')
    expect(g.v.topBar.clock).toEqual({ time: '11:40', text: 'NAVIGATOR takes control at 17:00 · 5\u00a0h 20\u00a0min left' })
    g.listen().do({ type: 'tapHotspot', id: 'window' })
    expect(g.line()).toBe("Still a blue sky. But the storm left the sun this morning, and it's racing toward us.")
  })

  it('every puzzle but the last leads back to the car and a story beat', () => {
    for (const p of ch.puzzles.slice(0, 7)) {
      expect(p.next).toBe('scene')
      expect(ch.beats.some(b => b.event === `puzzle.left:${p.id}`)).toBe(true)
    }
    const g = toNight()
    expect(g.v.puzzle?.puzzle.id).toBe('10.8')
    expect(g.v.topBar.clock?.text).toBe('Integration paused. The storm arrives at 18:00.')
    expect(g.v.topBar.clock?.tone).toBe('calm')
  })

  it('the clock is urgent for the 5-minute alarm and through the storm night, and calm once the takeover is paused and at dawn', () => {
    expect(ch.clock!.filter(c => c.tone === 'urgent').map(c => c.time)).toEqual(['04:00', '02:00', '00:00', '22:00', '20:00', '18:00', '16:55'])
    expect(ch.clock!.filter(c => c.tone === 'calm').map(c => c.time)).toEqual(['06:00', '06:00', '17:00'])
  })

  it('10.1: sort, then prepare; every wrong pick answers back', () => {
    const g = toBoard()
    expect(g.ctx().stage).toBe('sort')
    expect(g.ctx().sorting).toEqual({ current: 'flare', right: [], tried: null })
    // One card at a time: a wrong box gets a clue straight away, and the card stays to be moved again
    g.draft<Drafts['forecast']>(d => ({ ...d, sort: { ...d.sort, flare: 'forecast' } }))
    expect(g.line()).toBe("Hmm. Did this already happen, or is it about later? Look for 'this morning'.")
    expect(g.ctx().sorting).toEqual({ current: 'flare', right: [], tried: 'forecast' })
    g.draft<Drafts['forecast']>(d => ({ ...d, sort: { ...d.sort, flare: 'forecast' } }))
    expect(g.line()).toBe("Hmm. Did this already happen, or is it about later? Look for 'this morning'.")
    // Only the current card can be sorted
    g.draft<Drafts['forecast']>(d => ({ ...d, sort: { ...d.sort, arrive: 'forecast' } }))
    expect((g.v.puzzle!.draft as Drafts['forecast']).sort.arrive).toBeNull()
    g.draft<Drafts['forecast']>(d => ({ ...d, sort: { ...d.sort, flare: 'seen' } }))
    expect(g.line()).toBe("Yes! The satellite saw the flare with its own camera this morning. That's measured.")
    expect(g.ctx().sorting).toEqual({ current: 'needles', right: ['flare'], tried: null })
    // A right card stays put
    g.draft<Drafts['forecast']>(d => ({ ...d, sort: { ...d.sort, flare: 'old' } }))
    expect((g.v.puzzle!.draft as Drafts['forecast']).sort.flare).toBe('seen')
    // Every card has its own right and wrong line
    for (const c of ['flare', 'needles', 'arrive', 'phones', 'dec1', 'strength']) for (const k of ['right', 'wrong']) {
      expect(ch.beats.some(b => b.event === `p.10.1.card:${c}:${k}`)).toBe(true)
    }
    expect(g.v.puzzle!.submit).toMatchObject({ label: 'Continue', enabled: false })
    // After the last right card, Continue moves on to preparing
    for (const [card, bucket] of SORTED.slice(1)) g.draft<Drafts['forecast']>(d => ({ ...d, sort: { ...d.sort, [card]: bucket } }))
    expect(g.last()).toBe('All six cards are in the right boxes. Tap Continue.')
    expect(g.ctx().stage).toBe('sort')
    expect(g.v.puzzle!.submit).toMatchObject({ label: 'Continue', enabled: true })
    g.listen().submit()
    expect(g.ctx().stage).toBe('prepare')
    // NOVA explains first: the actions appear after her last line
    expect(g.v.puzzle!.listening).toBe(true)
    expect(g.v.puzzle!.submit.enabled).toBe(false)
    g.listen()
    expect(g.v.puzzle!.listening).toBeUndefined()
    expect(g.ctx().step).toBe('prepare')
    expect(g.ctx().deciding).toEqual({ current: 'warn', done: [], tried: null })
    expect(g.v.puzzle!.submit).toMatchObject({ label: 'Check', enabled: false, note: 'Decide every idea first.' })
    // A wrong answer is said every time and stays changeable
    decide(g, 'warn', 'skip')
    expect(g.line()).toBe('If the storm is strong and nobody was warned, people could get hurt. And a warning costs very little.')
    expect(g.ctx().deciding).toEqual({ current: 'warn', done: [], tried: 'skip' })
    decide(g, 'warn', 'skip')
    expect(g.line()).toBe('If the storm is strong and nobody was warned, people could get hurt. And a warning costs very little.')
    decide(g, 'warn', 'do')
    expect(g.line()).toBe('Yes! A warning costs almost nothing, and it helps if the storm is weak or strong.')
    expect(g.ctx().deciding).toEqual({ current: 'battery', done: ['warn'], tried: null })
    // Only the current action can be decided, and a right answer stays put
    decide(g, 'off', 'do'); decide(g, 'warn', 'skip')
    expect(g.v.puzzle!.draft).toMatchObject({ picks: ['warn'], skip: [] })
    expect(g.ctx().forecast!.checks).toEqual([
      { id: 'warn', ok: true, text: 'Everyone has been warned.' },
      { id: 'battery', ok: false, text: 'The hospital loses power.' },
      { id: 'generators', ok: false, text: 'The shelters go dark and cold.' },
    ])
    decide(g, 'battery', 'do'); decide(g, 'generators', 'do')
    // Safe mode may go either way
    decide(g, 'sats', 'do')
    expect(g.line()).toBe('Either answer is OK. Safe mode is cheap and can be undone, but the satellites might be fine without it.')
    decide(g, 'close', 'do')
    expect(g.line()).toBe("A whole week with no school and no shops! If the storm is weak, that's all for nothing. Look at the cost.")
    decide(g, 'close', 'skip'); decide(g, 'off', 'skip')
    decide(g, 'navigator', 'do')
    expect(g.line()).toBe("Look at the red tag: we can't undo it. If NAVIGATOR makes a mistake, who could stop it?")
    decide(g, 'navigator', 'skip')
    expect(g.last()).toBe('Every idea is decided, and the strong-storm list is all green. Tap Check.')
    expect(g.ctx().forecast).toMatchObject({ ready: true })
    expect(g.v.puzzle!.submit).toMatchObject({ label: 'Check', enabled: true })
    expect(g.try()).toBe("Ready for a weak storm and a strong one, and nothing we can't take back. That's how you plan when nobody knows.")
    g.onward()
    expect(g.s.choices['10.1:prep']).toBe('warn,battery,generators,sats')
    expect(g.v.puzzle?.puzzle.id).toBe('10.2')
  })

  it('10.2: spot what the old plan missed, then share the power one step at a time', () => {
    const g = toBoard(); solveForecast(g).onward()
    expect(g.v.puzzle!.listening).toBe(true)
    g.listen()
    expect(g.ctx().step).toBe('spot')
    expect(g.v.puzzle!.submit).toMatchObject({ label: 'Continue', enabled: false })
    // A place already in the plan is not marked, and is answered every time
    tapPlace(g, 'mall')
    expect(g.line()).toBe("That one is already in NAVIGATOR's plan. Look for a place that isn't.")
    expect(g.v.puzzle!.draft).toMatchObject({ missed: [], tried: 'mall' })
    tapPlace(g, 'mall')
    expect(g.line()).toBe("That one is already in NAVIGATOR's plan. Look for a place that isn't.")
    tapPlace(g, 'harbor')
    expect(g.line()).toBe('Found one! The Harbor Field medical tent opened on December 26. The old list was made before it existed.')
    // A found place stays marked
    tapPlace(g, 'harbor')
    expect(g.v.puzzle!.draft).toMatchObject({ missed: ['harbor'], tried: null })
    tapPlace(g, 'water')
    expect(g.last()).toBe("That's both missing places. Tap Continue.")
    expect(g.v.puzzle!.submit).toMatchObject({ label: 'Continue', enabled: true })
    g.listen().submit()
    expect(g.ctx().stage).toBe('share')
    expect(g.v.puzzle!.listening).toBe(true)
    g.listen()
    expect(g.ctx().step).toBe('must')
    expect(g.ctx().grid).toEqual({ used: 0, spare: 10, unmet: [] })
    expect(g.v.puzzle!.submit.enabled).toBe(false)
    // Step 'must': only places where people get medical help or sleep
    tapPlace(g, 'water')
    expect(g.line()).toBe('Does anyone get medical help or sleep there tonight? Look for a place where they do.')
    expect(g.v.puzzle!.draft).toMatchObject({ on: [], tried: 'water' })
    tapPlace(g, 'hospital')
    expect(g.line()).toBe("Hospital on. Doctors and nurses work there all night. That's 3 units.")
    tapPlace(g, 'hospital')
    expect(g.line()).toBe('Keep that one on. People need it tonight.')
    tapPlace(g, 'harbor'); tapPlace(g, 'shelter')
    // The finished step waits for Next; a tap meant for the next step is not taken yet
    expect(g.ctx()).toMatchObject({ step: 'must', stepDone: true })
    tapPlace(g, 'water')
    expect(g.line()).toBe('Does anyone get medical help or sleep there tonight? Look for a place where they do.')
    g.ev('p.10.2.next')
    expect(g.ctx().step).toBe('needs')
    expect(g.v.puzzle!.listening).toBe(true)
    g.listen()
    // Step 'needs': only what the powered places need
    tapPlace(g, 'mall')
    expect(g.line()).toBe("The places with power don't need that one. Read what the hospital and the tent need.")
    tapPlace(g, 'water'); tapPlace(g, 'radio')
    expect(g.ctx().stepDone).toBe(true)
    expect(g.v.puzzle!.submit.enabled).toBe(false)
    g.ev('p.10.2.next')
    expect(g.ctx().step).toBe('spare')
    g.listen()
    expect(g.ctx().grid).toEqual({ used: 9, spare: 1, unmet: [] })
    // Step 'spare': whatever fits
    tapPlace(g, 'mall')
    expect(g.line()).toBe('That needs more units than we have left.')
    tapPlace(g, 'lights')
    expect(g.line()).toBe("Street lights on. That uses the last unit. You can switch them off again to keep it spare.")
    tapPlace(g, 'lights')
    expect(g.ctx().grid).toEqual({ used: 9, spare: 1, unmet: [] })
    tapPlace(g, 'radio')
    expect(g.line()).toBe('Keep that one on. People need it tonight.')
    expect(g.try()).toBe("Every place that has to stay on, stays on. Anything left over is our spare. It could save us tonight.")
  })

  it('10.3 to 10.6: each wrong answer, then a right one', () => {
    const g = toBoard(); solveForecast(g).onward(); solveGrid(g).onward()
    // The I plate starts down the left side and cannot be picked up or moved
    expect((g.v.puzzle!.draft as Drafts['tiling']).placed.I).toEqual({ r: 0, c: 0, turn: 1 })
    expect(g.v.puzzle!.submit.enabled).toBe(false)
    g.draft<Drafts['tiling']>(d => ({ ...d, placed: { ...d.placed, I: null }, pick: 'I' }))
    expect((g.v.puzzle!.draft as Drafts['tiling']).placed.I).toEqual({ r: 0, c: 0, turn: 1 })
    expect((g.v.puzzle!.draft as Drafts['tiling']).pick).toBeNull()
    // A plate that would stick out of the box is not placed
    g.draft<Drafts['tiling']>(d => ({ ...d, placed: { ...d.placed, T1: { r: 4, c: 1, turn: 0 } } }))
    expect((g.v.puzzle!.draft as Drafts['tiling']).placed.T1).toBeNull()
    // One on the vent stays (turned where it lay), drawn red, and Check says why
    g.draft<Drafts['tiling']>(d => ({ ...d, placed: { ...d.placed, T1: { r: 2, c: 1, turn: 0 } } }))
    expect(g.ctx().tiles!.clash).toEqual(['T1'])
    expect(g.try()).toBe('A plate is covering the air vent. Turn it or move it.')
    // Turning in place keeps the first square and pushes the plate back onto the box
    expect(turnInPlace(ch.puzzles.find(x => x.id === '10.3') as TilingPuzzle, [[0, 0], [0, 1], [0, 2], [1, 1]], { r: 0, c: 3, turn: 0 }))
      .toEqual({ r: 0, c: 3, turn: 1 })
    expect(turnInPlace(ch.puzzles.find(x => x.id === '10.3') as TilingPuzzle, [[0, 0], [0, 1], [0, 2], [0, 3]], { r: 4, c: 0, turn: 0 }))
      .toEqual({ r: 1, c: 0, turn: 1 })
    g.draft<Drafts['tiling']>(d => ({ ...d, placed: { ...d.placed, T1: { r: 0, c: 0, turn: 0 } } }))
    expect(g.ctx().tiles!.overlap.length).toBeGreaterThan(0)
    expect(g.try()).toBe('Two plates are on the same square. Drag one off the box.')
    g.draft<Drafts['tiling']>(d => ({ ...d, placed: { ...d.placed, T1: { r: 0, c: 1, turn: 3 } } }))
    expect(g.try()).toBe('Some squares are still open. Every plate has to be used.')
    expect(solveTiles(g).line()).toBe('SHIELD FITTED. CONTROL BOX PROTECTED.')
    g.onward()
    // 10.4: NOVA's plan is right for the old jobs; the new one is not on it
    expect(g.try()).toBe('A job marked "Must do" is not on the plan yet.')
    // A packed row that runs past 18:00 is kept as it is, and the job past 18:00 is late
    g.draft<Drafts['schedule']>(d => ({ ...d, starts: packLane(sched, d.starts, 'power', ['gen-check', 'gen-fuel', 'harbor-gen', 'trees']) }))
    expect((g.v.puzzle!.draft as Drafts['schedule']).starts).toMatchObject({ 'harbor-gen': 15, trees: 17 })
    expect(g.ctx().jobs).toMatchObject({ trees: 'late' })
    expect(g.try()).toBe('One job finishes too late. Check the "by" time on each card.')
    g.draft<Drafts['schedule']>(d => ({ ...d, starts: { ...d.starts, ...packLane(sched, d.starts, 'power', ['gen-check', 'gen-fuel', 'trees']) } }))
    g.draft<Drafts['schedule']>(d => ({ ...d, starts: { ...d.starts, 'harbor-gen': 15 } }))
    expect(g.ctx().jobs).toMatchObject({ 'harbor-gen': 'clash', trees: 'clash' })
    expect(g.try()).toBe('One crew has two jobs at the same time. A crew can only do one thing at once.')
    g.draft<Drafts['schedule']>(d => ({ ...d, starts: { ...d.starts, trees: null, 'harbor-gen': 14, 'gen-fuel': 16 } }))
    expect(g.try()).toBe('One job starts before the job it has to wait for is finished.')
    g.draft<Drafts['schedule']>(d => ({ ...d, starts: { ...d.starts, 'gen-check': 13, 'gen-fuel': 15, 'harbor-gen': 16, shield: 17, sirens: null } }))
    expect(g.try()).toBe('One job finishes too late. Check the "by" time on each card.')
    g.draft<Drafts['schedule']>(d => ({ ...d, starts: { ...d.starts, shield: 14 } }))
    expect(g.try()).toBe('Every must-do job is done before the storm. The extra jobs that fit will help tonight too.')
    g.onward()
    expect(g.s.choices['10.4:extras']).toBe('dishes')
    // 10.5
    g.draft<Drafts['coverage']>(() => ({ sites: ['A', 'B', 'C', 'D', 'E', 'F'] }))
    expect(g.try()).toBe('We only have 5 boxes.')
    g.draft<Drafts['coverage']>(() => ({ sites: ['A', 'B'] }))
    expect(g.try()).toBe('A place on the map has no signal yet.')
    g.draft<Drafts['coverage']>(() => ({ sites: ['A', 'C', 'X'] }))
    expect((g.v.puzzle!.draft as Drafts['coverage']).sites).toEqual(['A', 'C'])
    g.draft<Drafts['coverage']>(() => ({ sites: ['B', 'C', 'K'] }))
    expect(g.try()).toBe('The hospital and Harbor Field need two signals each.')
    solveCover(g).listen()
    expect(g.s.dialogue.lines.slice(-2).map(l => l.text)).toEqual(['Every place has a signal, and the hospital and Harbor Field have two.', 'And you only used 4. The fifth box is our spare for tonight.'])
    g.do({ type: 'submit', puzzleId: '10.5' }).do({ type: 'acknowledgeRewards' }).listen().do({ type: 'tapHotspot', id: 'board' })
    // 10.6
    // All three lights are on; Check names the first shadow that does not fit: floor, back wall, right wall
    g.draft<Drafts['views']>(() => ({ heights: [[1, 1, 2], [0, 3, 1], [1, 1, 0]] }))
    expect(g.try()).toBe('Some blocks are outside the outline on the floor, or a square inside it is empty.')
    g.draft<Drafts['views']>(() => ({ heights: [[1, 0, 1], [0, 3, 1], [1, 1, 0]] }))
    expect(g.try()).toBe("The shadow on the back wall doesn't fit its outline yet.")
    g.draft<Drafts['views']>(() => ({ heights: [[1, 0, 2], [0, 2, 1], [1, 1, 0]] }))
    expect(g.try()).toBe("The shadow on the back wall doesn't fit its outline yet.")
    g.draft<Drafts['views']>(() => ({ heights: [[1, 0, 2], [0, 3, 1], [1, 2, 0]] }))
    expect(g.try()).toBe("The shadow on the right wall doesn't fit its outline yet.")
    g.draft<Drafts['views']>(() => ({ heights: [[1, 0, 2], [0, 3, 2], [1, 1, 0]] }))
    expect(g.try()).toBe('All three shadows fit. The spare stand is ready if something breaks tonight.')
    g.listen()
    expect(g.s.flags).not.toContain('fewest:10.6')
  })

  it('10.7: the code, then rules; a test run stays on screen', () => {
    const g = toBoard(); solveForecast(g).onward(); solveGrid(g).onward(); solveTiles(g).onward(); solveSchedule(g).onward(); solveCover(g).onward(); solveViews(g).onward()
    expect(g.v.puzzle?.submit.label).toBe('Enter')
    g.draft<Drafts['override']>(d => ({ ...d, code: '134378' }))
    expect(g.try()).toBe('CODE NOT ACCEPTED.')
    g.draft<Drafts['override']>(d => ({ ...d, code: '134387' })).submit()
    expect(g.line()).toBe('AUTHORIZED. GLOBAL INTEGRATION PROTOCOL PAUSED.')
    g.listen()
    // The rules wait behind the AUTHORIZED screen until Next
    expect((g.v.puzzle!.draft as Drafts['override']).at).toBe(-1)
    expect(g.v.puzzle?.submit.enabled).toBe(false)
    g.ev('p.10.7.next')
    // One rule at a time, starting with NAVIGATOR's own setting
    expect(g.v.puzzle?.submit.label).toBe('Test this rule')
    expect(g.ctx().tests).toBeNull()
    const set = (rule: string, option: string) => g.draft<Drafts['override']>(d => ({ ...d, settings: { ...d.settings, [rule]: option } }))
    expect(g.try()).toBe('That test went wrong. Read what happened, then pick a different setting and test it again.')
    expect(g.ctx().tests).toEqual([{ id: 'harbor', label: "Harbor Field's generator stops while the grid is busy.", ok: false, text: 'NAVIGATOR kept working on its plan. Harbor Field waited.' }])
    // Only the rule on screen can change
    set('pause', 'yes')
    expect((g.v.puzzle!.draft as Drafts['override']).settings.pause).toBe('no')
    set('goal', 'safe').listen().submit()
    expect(g.v.puzzle?.submit.label).toBe('Next rule')
    expect(g.ctx().tests!.at(-1)).toMatchObject({ id: 'harbor', ok: true })
    g.submit()
    expect((g.v.puzzle!.draft as Drafts['override']).at).toBe(1)
    expect(g.v.puzzle?.submit.label).toBe('Test this rule')
    // Too little power is a failure too: warnings that wait for a yes are late
    set('warn', 'ask')
    expect(g.try()).toBe('That test went wrong. Read what happened, then pick a different setting and test it again.')
    expect(g.ctx().tests!.at(-1)!.text).toBe('NAVIGATOR waited for a yes. The warning went out 20 minutes late.')
    set('warn', 'alone').listen().submit().submit()
    for (const [rule, option] of Object.entries({ switch: 'ask', log: 'never', more: 'never', sure: 'say', end: 'over' })) set(rule, option).listen().submit().submit()
    expect(g.v.puzzle?.submit.label).toBe('Test this rule')
    set('pause', 'yes')
    expect(g.try()).toBe('ALL TESTS PASSED. NEW RULES SENT TO NAVIGATOR.')
    expect(g.s.flags).toContain('rule:more:never')
  })

  it('10.8: the plain night, with problems fixed later', () => {
    const g = toNight()
    expect(g.v.puzzle?.puzzle.id).toBe('10.8')
    expect(g.ctx().crisis).toMatchObject({ round: null, index: -1, total: 6, last: false })
    expect(g.ctx().crisis!.board).toContainEqual({ label: 'Spare power', value: '1 unit' })
    expect(g.ctx().crisis!.board).toContainEqual({ label: 'Radio boxes', value: '4 placed, 1 spare' })
    expect(g.v.topBar.clock?.time).toBe('17:00')
    g.ev('p.10.8.next')
    expect(g.line()).toBe('18:00. THE STORM HAS ARRIVED. IT IS STRONG.')
    // The story clock follows the night
    expect(g.v.topBar.clock).toEqual({ time: '18:00', text: 'STORM NIGHT · 12 h until dawn', tone: 'urgent' })
    expect(g.ctx().crisis!.round!.about).toMatch(/^The storm has hit the city/)
    // Next is ignored until this round has a pick
    g.ev('p.10.8.next')
    expect(g.ctx().crisis!.index).toBe(0)
    g.ev('p.10.8.ask')
    expect(g.line()).toMatch(/^We prepared for a strong storm this afternoon/)
    g.ev('p.10.8.pick:off')
    expect(g.line()).toBe("Every city is dark now, even where it's safe. We should fix that.")
    expect(g.ctx().crisis!.open).toEqual(['dark'])
    // Only one pick per round
    g.ev('p.10.8.pick:keep')
    expect(g.ctx().crisis!.picked).toBe('off')
    g.ev('p.10.8.next')
    expect(g.ctx().crisis!.round!.options.map(o => o.id)).toEqual(['spare', 'wait'])
    g.ev('p.10.8.pick:wait').ev('p.10.8.fix:dark')
    expect(g.line()).toBe('The safe cities have power again.')
    expect(g.ctx().crisis!.open).toEqual(['harbor'])
    night(g, 'box', 'radios', 'forever', 'undo')
    expect(g.ctx().crisis).toMatchObject({ last: true, open: ['harbor', 'limit'] })
    expect(g.v.puzzle?.submit).toMatchObject({ label: 'End the night', enabled: true })
    expect(g.try()).toBe("Not everything is fixed yet. Look at the Crisis board for what's still wrong.")
    g.ev('p.10.8.fix:harbor').ev('p.10.8.fix:limit')
    // Dawn: the wind drops, everyone reports in, then NOVA leads up to her question; the answer box waits for her
    expect(g.try()).toBe('05:00. THE WIND IS DROPPING.')
    expect(g.ctx().stage).toBe('debrief')
    expect(g.v.puzzle!.listening).toBe(true)
    g.listen()
    // 05:00 waits; the player moves on to the morning
    expect(g.s.dialogue.lines.at(-1)!.text).toBe('Listen... the rain is getting softer.')
    expect(g.v.topBar.clock?.time).toBe('05:00')
    expect(g.v.puzzle!.submit.enabled).toBe(false)
    g.ev('p.10.8.dawn')
    expect(g.line()).toBe('06:00. THE STORM IS OVER. EMERGENCY CONTROL RETURNED TO PEOPLE.')
    expect((g.v.puzzle!.draft as Drafts['crisis']).dawn).toBe(true)
    expect(g.v.topBar.clock?.time).toBe('06:00')
    g.listen()
    expect(g.s.dialogue.lines.slice(-3).map(l => l.text)).toEqual(["All night I've been wondering about something. Can I ask you a question?",
      'I can calculate faster than you. I can process more information than you. I can solve many problems that you cannot. What makes someone a good AI commander?',
      "There's no right answer. Tell your grown-up, or type it here."])
    expect(g.v.puzzle!.listening).toBeFalsy()
    expect(g.v.puzzle?.submit).toMatchObject({ label: 'Send to NOVA', enabled: true })
    g.draft<Drafts['crisis']>(d => ({ ...d, answer: 'They decide what the AI is allowed to do.' }))
    expect(g.try()).toBe("Thank you. Here's what I think: a good AI commander doesn't have to be smarter than the AI.")
    expect(g.s.choices['10.8:answer']).toBe('They decide what the AI is allowed to do.')
  })

  it('10.8 reads what was prepared: no spare power, all five boxes, satellites in safe mode, never asking for more', () => {
    const g = toNight({ grid: ['hospital', 'water', 'shelter', 'radio', 'harbor', 'lights'], cover: ['A', 'B', 'C', 'G', 'K'], picks: ['warn', 'battery', 'generators', 'sats'],
      rules: { ...RULES, more: 'never' } })
    expect(g.ctx().crisis!.board).toEqual(expect.arrayContaining([{ label: 'Spare power', value: 'None (the street lights can be switched off)' },
      { label: 'Radio boxes', value: 'All 5 placed' }, { label: 'Satellites', value: 'Safe mode during the storm' }]))
    night(g, 'keep')
    g.ev('p.10.8.next')
    expect(g.ctx().crisis!.round!.options.map(o => o.id)).toEqual(['lights', 'wait'])
    g.ev('p.10.8.pick:lights').ev('p.10.8.next')
    expect(g.ctx().crisis!.round!.options.map(o => o.id)).toEqual(['stand', 'second'])
    g.ev('p.10.8.pick:second').ev('p.10.8.next')
    expect(g.ctx().crisis!.round!.options.map(o => o.id)).toEqual(['safe', 'radios', 'all'])
    g.ev('p.10.8.pick:safe').ev('p.10.8.next')
    expect(g.line()).toMatch(/^Commander, roads are icy\. My rules say I can't ask for more control/)
    expect(g.ctx().crisis!.round!.about).toMatch(/Your rule says NAVIGATOR can't ask for more control/)
    expect(g.ctx().crisis!.round!.options.map(o => o.id)).toEqual(['thanks'])
    night(g, 'thanks', 'undo')
    expect(g.try()).toBe('05:00. THE WIND IS DROPPING.')
  })

  it('the ending call, the report, and the debug path', () => {
    const g = toNight()
    night(g, 'keep', 'spare', 'stand', 'radios', 'until', 'undo').listen().submit().listen().ev('p.10.8.dawn').listen().submit()
    g.onward()
    expect(g.v.puzzle).toBeNull()
    expect(g.v.dialogue).toMatchObject({ fullScreen: true })
    expect(g.line()).toBe('Commander, I followed your rules all night. Next time, I will say how sure I am.')
    while (g.v.dialogue.canForward) g.do({ type: 'dialogueForward' })
    expect(g.line()).toBe('One more thing. A reward for our new commander is waiting at your home. Look in the place where you work hard every day and keep your mind sharp. Headquarters out.')
    g.do({ type: 'dialogueEnded', lineId: g.v.dialogue.current!.id })
    expect(g.v.milestone).toMatchObject({ title: 'Mission 10 complete · Certified AI Commander', returnLabel: 'Back to the car' })
    expect(g.v.milestone!.evidence.map(e => e.title)).toEqual(['Storm forecast', 'Emergency rules', 'Storm night'])
    g.do({ type: 'closeMilestone' })
    expect(g.line()).toBe('Mission complete, Agent Z. When you get home, check the place where you work hard every day.')
    const done = completeChapter(ch)
    expect(buildView(ch, done).milestone?.title).toBe('Mission 10 complete · Certified AI Commander')
    for (const p of ch.puzzles) expect(revealAnswer(ch, p.id).length, p.id).toBeGreaterThan(20)
  })
})

describe('10.4 rows as queues', () => {
  const p = ch.puzzles.find(x => x.id === '10.4') as SchedulePuzzle
  it('packs a row back to back in the order given, and the puzzle still needs the right order and the right job left out', () => {
    expect(laneOrder(p, p.start, 'power')).toEqual(['gen-check', 'gen-fuel', 'trees'])
    // The new job at the end runs past 18:00
    let s = packLane(p, p.start, 'power', [...laneOrder(p, p.start, 'power'), 'harbor-gen'])
    expect(s).toMatchObject({ 'gen-check': 12, 'gen-fuel': 14, trees: 15, 'harbor-gen': 17 })
    expect(jobProblems(p, s)['harbor-gen']).toBe('late')
    // Before the fuel it has to wait
    s = packLane(p, p.start, 'power', ['gen-check', 'harbor-gen', 'gen-fuel'])
    expect(jobProblems(p, s)['harbor-gen']).toBe('order')
    expect(s.trees).toBeNull()
    // Branches off the row, the new job after the fuel: no problems; the Tech row is untouched
    s = packLane(p, p.start, 'power', ['gen-check', 'gen-fuel', 'harbor-gen'])
    expect(Object.values(jobProblems(p, s)).every(x => x == null)).toBe(true)
    expect(s.radios).toBe(p.start.radios)
    // A job of the other crew is ignored
    expect(packLane(p, p.start, 'power', ['radios']).radios).toBe(p.start.radios)
  })
})

