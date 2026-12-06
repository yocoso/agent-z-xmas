import { describe, expect, it } from 'vitest'
import raw from '../content/ch01/chapter.json'
import type { Chapter } from '../src/contracts/chapter'
import type { Action } from '../src/contracts/view'
import { reduce, start } from '../src/engine/game'
import { completeChapter, parentView, revealAnswer } from '../src/engine/parent'
import type { Save } from '../src/engine/save'
import { buildView } from '../src/engine/view'

const ch = raw as unknown as Chapter
const run = (s: Save, ...actions: Action[]) => actions.reduce((acc, a) => reduce(ch, acc, a), s)
const fresh = () => run(start(ch), { type: 'answerCall' }, { type: 'choose', optionId: 'in' })

describe('parent controls', () => {
  it('skipping a later puzzle also solves what it needs, quietly, with rewards', () => {
    const s = run(fresh(), { type: 'parentSkip', puzzleId: '1.3' })
    expect(s.solved).toEqual(['1.1', '1.2', '1.3'])
    expect(s.evidence).toEqual(expect.arrayContaining(['ev.roster', 'ev.deleted']))
    expect(s.rewardCards).toEqual([])
    const status = (id: string) => buildView(ch, s).scene.hotspots.find(h => h.id === id)!.status
    expect([status('wallscreen'), status('safe'), status('computer')]).toEqual(['available', 'available', 'done'])
  })

  it('skipping every puzzle reaches the milestone', () => {
    const s = run(fresh(), { type: 'parentSkip', puzzleId: '1.9' }, { type: 'parentSkip', puzzleId: '1.6' }, { type: 'parentSkip', puzzleId: '1.5' })
    expect(s.solved).toHaveLength(9)
    expect(buildView(ch, s).milestone?.title).toBe('Mission 1 complete')
  })

  it('skipping the open puzzle closes it', () => {
    let s = run(fresh(), { type: 'parentSkip', puzzleId: '1.6' })
    s = run(s, { type: 'tapHotspot', id: 'wallscreen' })
    expect(s.openPuzzle).toBe('1.4')
    s = run(s, { type: 'parentSkip', puzzleId: '1.4' })
    expect(s.openPuzzle).toBeNull()
  })

  it('resetting a puzzle undoes it and everything after it, including rewards and drafts', () => {
    let s = run(fresh(), { type: 'parentSkip', puzzleId: '1.5' })
    s = run(s, { type: 'tapHotspot', id: 'bookshelf' }, { type: 'takeFromCloseup' })
    expect(s.items).toContain('binder')
    s = run(s, { type: 'parentReset', puzzleId: '1.4' })
    expect(s.solved).toEqual(['1.1', '1.2', '1.3'])
    expect(s.evidence).not.toContain('ev.note')
    expect(s.items).not.toContain('binder')
    s = run(s, { type: 'tapHotspot', id: 'wallscreen' })
    expect(s.openPuzzle).toBe('1.4')
    expect(s.drafts['1.4']).toEqual(['dock'])
  })

  it('reset lets the story play again', () => {
    let s = run(fresh(), { type: 'parentSkip', puzzleId: '1.1' })
    s = run(s, { type: 'tapHotspot', id: 'computer' }, { type: 'parentReset', puzzleId: '1.2' })
    expect(s.firedBeats).not.toContain('b.1.2.open')
    s = run(s, { type: 'tapHotspot', id: 'computer' })
    expect(s.firedBeats).toContain('b.1.2.open')
  })

  it('shows status and reveals answers without changing progress', () => {
    const s = run(fresh(), { type: 'parentSkip', puzzleId: '1.2' })
    const pv = parentView(ch, s)
    expect(pv.puzzles.map(p => p.status)).toEqual(['solved', 'solved', 'available', 'locked', 'locked', 'locked', 'available', 'locked', 'locked'])
    expect(revealAnswer(ch, '1.2')).toBe('5281')
    expect(revealAnswer(ch, '1.4')).toBe('Dock → Junction → Workshop → Junction → Comms → Control → Exit')
    expect(revealAnswer(ch, '1.9')).toMatch(/^ENDEAVOUR, then California Science Center/)
    expect(revealAnswer(ch, '1.3')).toMatch(/P-12 Voyager/)
    for (const p of ch.puzzles) expect(revealAnswer(ch, p.id).length).toBeGreaterThan(0)
  })
})

describe('debug: complete chapter', () => {
  it('builds a save as if the chapter had been played to the end', () => {
    const s = completeChapter(ch)
    expect(s.solved.sort()).toEqual(ch.puzzles.map(p => p.id).sort())
    expect(s.items.sort()).toEqual(['binder', 'compass'])
    expect(s.flags).toContain('photo.flipped')
    expect(s.evidence.length).toBeGreaterThanOrEqual(10)
    expect(s.milestone).toBe(true)
    const v = buildView(ch, s)
    expect(v.milestone?.title).toBe('Mission 1 complete')
    expect(v.rewardCards).toEqual([])
  })
})
