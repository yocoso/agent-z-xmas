/**
 * UI fixtures, produced by the real engine. Each fixture is a named moment of play reached by real Actions.
 *
 *   npm run fixtures:ch01    → rewrites content/ch01/fixtures/*.json
 *   npm test                 → fails if the files no longer match what the engine produces
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import raw from '../content/ch01/chapter.json'
import type { Chapter } from '../src/contracts/chapter'
import type { Action } from '../src/contracts/view'
import { reduce, start } from '../src/engine/game'
import { parentView } from '../src/engine/parent'
import type { Save } from '../src/engine/save'
import { buildView } from '../src/engine/view'

const ch = raw as unknown as Chapter
const CLOCK = new Date('2026-12-19T14:20:00Z')
const dir = new URL('../content/ch01/fixtures/', import.meta.url)

class Play {
  s: Save = reduce(ch, start(ch, CLOCK), { type: 'answerCall' }, CLOCK)
  do(...actions: Action[]) { for (const a of actions) this.s = reduce(ch, this.s, a, CLOCK); return this }
  /** Let the dialogue run to the end of what is queued, as the UI would. */
  listen() {
    for (let i = 0; i < 200; i++) {
      const v = buildView(ch, this.s).dialogue
      if (!v.current || v.choices.length) break
      const before = this.s
      this.do({ type: 'dialogueEnded', lineId: v.current.id })
      if (this.s === before) break
    }
    return this
  }
  tap(id: string) { return this.do({ type: 'tapHotspot', id }) }
  solve(id: string, draft: unknown) { return this.do({ type: 'draft', puzzleId: id, draft }, { type: 'submit', puzzleId: id }).listen() }
}

const SORT = { s1: 'record', s2: 'guess', s3: 'record', s4: 'record', s5: 'guess', s6: 'record' }
const office = () => {
  const p = new Play().listen().do({ type: 'choose', optionId: 'in' }).listen()
  p.tap('photo').listen().do({ type: 'flipCloseup' }).listen().do({ type: 'closeCloseup' })
  for (const id of ['calendar', 'plaque', 'coffee', 'bookshelf', 'radio']) p.tap(id).listen()
  p.do({ type: 'closeCloseup' })
  return p
}
const afterComputer = () => office().tap('summary').listen().solve('1.1', SORT).tap('computer').listen().solve('1.2', { code: '5281', marks: {}, positions: {} })
const afterFolders = () => {
  const p = afterComputer().do({ type: 'event', name: 'puzzle.idle:1.3:30' }).listen().do({ type: 'choose', optionId: 'check' }).listen()
  p.do({ type: 'draft', puzzleId: '1.3', draft: { challenge: 'check', slots: ['ev.photo', 'ev.calendar'], greyed: [], pick: null } }, { type: 'event', name: 'p.1.3.verify' }).listen()
  return p.solve('1.3', { challenge: 'check', slots: ['ev.photo', 'ev.calendar'], greyed: ['P-14'], pick: 'P-12' })
}
const afterNote = () => afterFolders().tap('wallscreen').listen()
  .solve('1.4', ['dock', 'hub', 'workshop', 'hub', 'comms', 'control', 'exit'])
  .solve('1.5', ['B', 'D', 'E', 'A', 'C']).tap('bookshelf').listen().do({ type: 'takeFromCloseup' }).listen().do({ type: 'acknowledgeRewards' }, { type: 'closeCloseup' })
const NUMBERS = ['15', '33', '14', '15', '11', '51', '34', '45', '42']

/** Named moments. The dialogue shows the line the player would see right after the last action. */
function scenarios(): [string, Play][] {
  return [
    ['incoming-call', Object.assign(new Play(), { s: start(ch, CLOCK) })],
    ['opening-call', new Play().listen()],
    ['office-start', new Play().listen().do({ type: 'choose', optionId: 'in' })],
    ['closeup-photo-front', new Play().listen().do({ type: 'choose', optionId: 'in' }).listen().tap('photo')],
    ['closeup-photo-back', new Play().listen().do({ type: 'choose', optionId: 'in' }).listen().tap('photo').listen().do({ type: 'flipCloseup' })],
    ['office-summary-ready', office()],
    ['puzzle-1.1', office().tap('summary')],
    ['puzzle-1.2', office().tap('summary').listen().solve('1.1', SORT).tap('computer')],
    ['puzzle-1.3', office().tap('summary').listen().solve('1.1', SORT).tap('computer').listen().do({ type: 'draft', puzzleId: '1.2', draft: { code: '5281', marks: {}, positions: {} } }, { type: 'submit', puzzleId: '1.2' })],
    ['puzzle-1.3-choice', afterComputer().do({ type: 'event', name: 'puzzle.idle:1.3:30' }).listen()],
    ['puzzle-1.3-evidence', afterComputer().do({ type: 'event', name: 'puzzle.idle:1.3:30' }).listen().do({ type: 'choose', optionId: 'check' })],
    ['puzzle-1.3-filter', afterComputer().do({ type: 'event', name: 'puzzle.idle:1.3:30' }).listen().do({ type: 'choose', optionId: 'check' }).listen()
      .do({ type: 'draft', puzzleId: '1.3', draft: { challenge: 'check', slots: ['ev.photo', 'ev.calendar'], greyed: [], pick: null } }, { type: 'event', name: 'p.1.3.verify' })],
    ['office-after-1.3', afterFolders()],
    ['review-computer', afterFolders().tap('computer')],
    ['office-back-from-puzzle', afterFolders().tap('wallscreen').listen().do({ type: 'back' })],
    ['puzzle-1.4', afterFolders().tap('wallscreen')],
    ['puzzle-1.5', afterFolders().tap('wallscreen').listen().do({ type: 'draft', puzzleId: '1.4', draft: ['dock', 'hub', 'workshop', 'hub', 'comms', 'control', 'exit'] }, { type: 'submit', puzzleId: '1.4' })],
    ['closeup-binder', afterFolders().tap('wallscreen').listen().solve('1.4', ['dock', 'hub', 'workshop', 'hub', 'comms', 'control', 'exit']).solve('1.5', ['B', 'D', 'E', 'A', 'C']).tap('bookshelf')],
    ['puzzle-1.6', afterNote().tap('safe')],
    ['hint-level-2', afterNote().tap('safe').listen().do({ type: 'hint' }).listen().do({ type: 'hint' })],
    ['reward-1.6', afterNote().tap('safe').listen().do({ type: 'draft', puzzleId: '1.6', draft: '6294' }, { type: 'submit', puzzleId: '1.6' })],
    ['puzzle-1.7', afterNote().tap('radio')],
    ['puzzle-1.8', afterNote().tap('radio').listen().do({ type: 'draft', puzzleId: '1.7', draft: 89.7 }, { type: 'submit', puzzleId: '1.7' })],
    ['puzzle-1.9', afterNote().tap('radio').listen().solve('1.7', 89.7).do({ type: 'draft', puzzleId: '1.8', draft: NUMBERS }, { type: 'submit', puzzleId: '1.8' })],
    ['puzzle-1.9-followup', afterNote().tap('radio').listen().solve('1.7', 89.7).solve('1.8', NUMBERS)
      .do({ type: 'draft', puzzleId: '1.9', draft: { letters: [...'ENDEAVOUR'], followUp: null } }, { type: 'submit', puzzleId: '1.9' })],
    ['puzzle-1.9-no-binder', office().tap('summary').listen().solve('1.1', SORT).tap('radio').listen().solve('1.7', 89.7).solve('1.8', NUMBERS).tap('radio')],
    ['final-reveal', afterNote().tap('safe').listen().solve('1.6', '6294').do({ type: 'acknowledgeRewards' }).tap('radio').listen()
      .solve('1.7', 89.7).solve('1.8', NUMBERS).solve('1.9', { letters: [...'ENDEAVOUR'], followUp: null })
      .do({ type: 'draft', puzzleId: '1.9', draft: { letters: [...'ENDEAVOUR'], followUp: 'csc' } }, { type: 'submit', puzzleId: '1.9' })],
    ['chapter-complete', afterNote().tap('safe').listen().solve('1.6', '6294').do({ type: 'acknowledgeRewards' }).tap('radio').listen()
      .solve('1.7', 89.7).solve('1.8', NUMBERS).solve('1.9', { letters: [...'ENDEAVOUR'], followUp: null })
      .do({ type: 'draft', puzzleId: '1.9', draft: { letters: [...'ENDEAVOUR'], followUp: 'csc' } }, { type: 'submit', puzzleId: '1.9' }).listen()],
  ]
}

const views = () => scenarios().map(([name, p]) => ({ name, view: buildView(ch, p.s) }))
const parent = () => [
  { name: 'parent-start', view: parentView(ch, new Play().listen().do({ type: 'choose', optionId: 'in' }).s) },
  { name: 'parent-mid-chapter', view: parentView(ch, afterFolders().s, true) },
]
const text = (x: unknown) => JSON.stringify(x, null, 1) + '\n'

describe('chapter 1 fixtures', () => {
  if (process.env.UPDATE_FIXTURES) {
    it('writes the fixture files', () => {
      mkdirSync(dir, { recursive: true })
      writeFileSync(new URL('views.json', dir), text(views()))
      writeFileSync(new URL('parent.json', dir), text(parent()))
    })
    return
  }
  it('views.json matches the engine (run npm run fixtures:ch01 after content or engine changes)', () => {
    expect(readFileSync(new URL('views.json', dir), 'utf8')).toBe(text(views()))
  })
  it('parent.json matches the engine', () => {
    expect(readFileSync(new URL('parent.json', dir), 'utf8')).toBe(text(parent()))
  })
  it('each scenario reached the screen its name promises', () => {
    const v = Object.fromEntries(views().map(x => [x.name, x.view]))
    expect(v['incoming-call'].incomingCall?.caller).toBe('Headquarters')
    expect(v['incoming-call'].dialogue.current).toBeNull()
    expect(v['opening-call'].incomingCall).toBeNull()
    expect(v['opening-call'].dialogue.fullScreen).toBe(true)
    expect(v['closeup-photo-back'].closeup?.flipped).toBe(true)
    for (const id of ['1.1', '1.2', '1.3', '1.4', '1.5', '1.6', '1.7', '1.8', '1.9']) expect(v[`puzzle-${id}`].puzzle?.puzzle.id).toBe(id)
    expect(v['puzzle-1.3-choice'].dialogue.choices).toHaveLength(3)
    expect(v['puzzle-1.3-evidence'].puzzle?.context.stage).toBe('evidence')
    expect(v['puzzle-1.3-filter'].puzzle?.context.stage).toBe('filter')
    expect(v['puzzle-1.9-followup'].puzzle?.context.stage).toBe('followUp')
    expect(v['puzzle-1.9-no-binder'].puzzle?.context.items).not.toContain('binder')
    expect(v['hint-level-2'].dialogue.hintLevel).toBe(2)
    expect(v['reward-1.6'].rewardCards.length).toBeGreaterThan(0)
    expect(v['closeup-binder'].closeup?.asset).toBe('art.binder')
    expect(v['chapter-complete'].milestone).not.toBeNull()
  })
})
