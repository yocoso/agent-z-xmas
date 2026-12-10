/**
 * Glue for the UI: one object that holds the chapter, the current save and its storage.
 *
 *   const session = createSession(chapter, localStorage)
 *   const view = session.view()            // render this
 *   session.dispatch(action)               // on every Action; saves immediately
 *
 * Storage can be evicted by the browser, so the parent panel should still offer export (transfer.ts).
 */
import type { Chapter } from '../contracts/chapter'
import type { Action, ParentView, ViewModel } from '../contracts/view'
import { fitSave, reduce, start } from './game'
import { completeChapter, parentView, revealAnswer } from './parent'
import { SAVE_VERSION, type Save } from './save'
import { decodeTransfer, encodeTransfer, importSave, summarize } from './transfer'
import { buildView } from './view'

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export interface Session {
  view(): ViewModel
  dispatch(action: Action): ViewModel
  /** Start the chapter over (parent panel). The old save becomes the backup. */
  restart(): ViewModel
  /** Debug: replace progress with a fully played chapter. The old progress becomes the backup. */
  debugComplete(): ViewModel
  exportCode(): Promise<string>
  /** Check a scanned code and describe it, without changing anything yet. */
  previewCode(code: string): Promise<ReturnType<typeof summarize>>
  /** Replace this device's progress with a scanned code; the old progress is kept as the backup. */
  importCode(code: string): Promise<ViewModel>
  hasBackup(): boolean
  restoreBackup(): ViewModel
  /** Parent panel: puzzle status. Skip and reset go through dispatch (parentSkip, parentReset). */
  parentView(): ParentView
  /** Parent panel: the answer to one puzzle. Does not change progress. */
  revealAnswer(puzzleId: string): string
}

/** Debug switch (stored on the device): treat every time lock as already open (3.1's cabin button before 1:30). */
export const SKIP_TIME_LOCKS_KEY = 'agent-z:debug:skip-time-locks'
const AFTER_EVERY_LOCK = new Date('2099-01-01T00:00:00')

export function createSession(ch: Chapter, store: Store): Session {
  const now = () => (store.getItem(SKIP_TIME_LOCKS_KEY) === '1' ? AFTER_EVERY_LOCK : new Date())
  const key = `agent-z:${ch.id}:save`
  const backupKey = `agent-z:${ch.id}:backup`

  const read = (k: string): Save | null => {
    try {
      const s = JSON.parse(store.getItem(k) ?? 'null') as Save | null
      return s && s.version === SAVE_VERSION && s.chapterId === ch.id ? fitSave(ch, s) : null
    } catch {
      return null
    }
  }
  const write = (k: string, s: Save) => {
    try { store.setItem(k, JSON.stringify(s)) } catch { /* storage full or blocked: keep playing in memory */ }
  }

  // A new save: choices carried over from earlier chapters' saves (8: NOVA's Day 3 share switch; 9: the 2.2 guess)
  const fresh = (): Save => {
    const s = start(ch)
    const flags = (ch.carry ?? []).filter(c => {
      try {
        const other = JSON.parse(store.getItem(`agent-z:${c.from}:save`) ?? 'null') as Save | null
        const raw = other?.choices?.[c.choice]
        if (raw === undefined) return c.fallback
        if (c.equals !== undefined) return raw === c.equals
        return Boolean((JSON.parse(raw) as Record<string, unknown>)[c.key ?? ''])
      } catch { return c.fallback }
    }).map(c => c.flag)
    return flags.length ? { ...s, flags: [...s.flags, ...flags] } : s
  }
  let save = read(key) ?? fresh()
  write(key, save)

  const session: Session = {
    view: () => buildView(ch, save, now()),
    dispatch(action) {
      const t = now()
      // The save keeps the real time; only the time locks see the debug clock
      const next = reduce(ch, save, action, t)
      if (next !== save) { save = { ...next, updatedAt: new Date().toISOString() }; write(key, save) }
      return buildView(ch, save, t)
    },
    debugComplete() {
      write(backupKey, save)
      save = completeChapter(ch)
      write(key, save)
      return buildView(ch, save)
    },
    restart() {
      write(backupKey, save)
      save = fresh()
      write(key, save)
      return buildView(ch, save)
    },
    exportCode: () => encodeTransfer(save),
    previewCode: async code => summarize(ch, await decodeTransfer(code, ch.id)),
    async importCode(code) {
      const result = importSave(save, await decodeTransfer(code, ch.id))
      write(backupKey, result.backup)
      save = fitSave(ch, result.save)
      write(key, save)
      return buildView(ch, save)
    },
    hasBackup: () => read(backupKey) !== null,
    parentView: () => parentView(ch, save, read(backupKey) !== null),
    revealAnswer: id => revealAnswer(ch, id),
    restoreBackup() {
      const b = read(backupKey)
      if (!b) return buildView(ch, save)
      write(backupKey, save)
      save = b
      write(key, save)
      return buildView(ch, save)
    },
  }
  return session
}
