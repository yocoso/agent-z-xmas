import { describe, expect, it } from 'vitest'
import raw from '../content/ch01/chapter.json'
import type { Chapter } from '../src/contracts/chapter'
import type { Action } from '../src/contracts/view'
import { reduce, start } from '../src/engine/game'
import { decodeTransfer, encodeTransfer, importSave, summarize, TransferError } from '../src/engine/transfer'

const ch = raw as unknown as Chapter

function midGame() {
  let s = start(ch)
  const actions: Action[] = [
    { type: 'answerCall' },
    { type: 'choose', optionId: 'in' },
    ...['photo', 'calendar', 'plaque', 'coffee', 'bookshelf', 'radio', 'summary'].map(id => ({ type: 'tapHotspot', id }) as Action),
    { type: 'draft', puzzleId: '1.1', draft: { s1: 'record', s2: 'guess', s3: 'record', s4: 'record', s5: 'guess', s6: 'record' } },
    { type: 'submit', puzzleId: '1.1' },
    { type: 'tapHotspot', id: 'computer' },
    { type: 'draft', puzzleId: '1.2', draft: { code: '5281', marks: {}, positions: {} } },
    { type: 'submit', puzzleId: '1.2' },
  ]
  for (const a of actions) s = reduce(ch, s, a, new Date('2026-12-19T14:20:00Z'))
  return s
}

describe('progress transfer (QR code)', () => {
  it('round-trips progress, drafts and evidence', async () => {
    const save = midGame()
    const back = await decodeTransfer(await encodeTransfer(save), 'ch01')
    expect(back.solved).toEqual(save.solved)
    expect(back.evidence).toEqual(save.evidence)
    expect(back.openPuzzle).toBe('1.3')
    expect(back.dialogue.lines).toEqual([])
  })

  it('fits comfortably in one QR code', async () => {
    const code = await encodeTransfer(midGame())
    expect(code.length).toBeLessThan(1500)
  })

  it('rejects damaged, foreign and wrong-chapter codes', async () => {
    const code = await encodeTransfer(midGame())
    const [p, body, sum] = code.split('.')
    await expect(decodeTransfer('hello')).rejects.toBeInstanceOf(TransferError)
    await expect(decodeTransfer(`${p}.${body}.00000000`)).rejects.toMatchObject({ kind: 'checksum' })
    await expect(decodeTransfer(`${p}.${body.slice(0, -4)}.${sum}`)).rejects.toBeInstanceOf(TransferError)
    await expect(decodeTransfer(code, 'ch02')).rejects.toMatchObject({ kind: 'chapter' })
  })

  it('summarizes before overwriting and keeps the old save as a backup', () => {
    const current = start(ch)
    const incoming = midGame()
    expect(summarize(ch, incoming)).toMatchObject({ chapter: 'The Missing Scientist', solved: 2, total: 9, finished: false })
    const { save, backup } = importSave(current, incoming)
    expect(backup).toBe(current)
    expect(save.solved).toEqual(['1.1', '1.2'])
  })
})

describe('session storage', () => {
  const memory = () => {
    const m = new Map<string, string>()
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m }
  }

  it('saves on every action and resumes from storage', async () => {
    const { createSession } = await import('../src/engine/session')
    const store = memory()
    const a = createSession(ch, store)
    a.dispatch({ type: 'answerCall' })
    a.dispatch({ type: 'choose', optionId: 'in' })
    a.dispatch({ type: 'tapHotspot', id: 'coffee' })
    const b = createSession(ch, store)
    expect(b.view().scene.hotspots.find(h => h.id === 'coffee')!.attention).toBe(false)
  })

  it('moves progress between two devices and can undo the import', async () => {
    const { createSession } = await import('../src/engine/session')
    const phone = createSession(ch, memory())
    const tablet = createSession(ch, memory())
    phone.dispatch({ type: 'answerCall' })
    phone.dispatch({ type: 'choose', optionId: 'in' })
    for (const id of ['photo', 'calendar', 'plaque', 'coffee', 'bookshelf', 'radio']) phone.dispatch({ type: 'tapHotspot', id })
    const code = await phone.exportCode()
    expect((await tablet.previewCode(code)).solved).toBe(0)
    const view = await tablet.importCode(code)
    expect(view.scene.hotspots.find(h => h.id === 'summary')!.status).toBe('available')
    expect(tablet.hasBackup()).toBe(true)
    const undone = tablet.restoreBackup()
    expect(undone.scene.hotspots.find(h => h.id === 'summary')!.status).toBe('hidden')
  })
})
