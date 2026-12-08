import { useEffect, useMemo, useState } from 'react'
import type { ViewModel } from '../contracts/view'
import { createSession, SKIP_TIME_LOCKS_KEY, type Session } from '../engine/session'
import { prepareOffline } from '../offline'
import { ChapterView } from './ChapterView'
import { ParentPanel } from './ParentPanel'
import { chapterContent, missions, type MissionInfo } from './chapters'

/** While testing: the Jump to menu and debug answers. Shown on the dev server, or with ?debug in the address. */
const debug = import.meta.env.DEV || new URLSearchParams(location.search).has('debug')
const ACTIVE_KEY = 'agent-z:active'

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
function storage(): Store {
  try { return window.localStorage } catch { return { getItem: () => null, setItem: () => {}, removeItem: () => {} } }
}

/**
 * The campaign: one session (save) per built chapter, and the chapter being played. Each chapter keeps its own
 * progress; the mission list shows all of them.
 */
export default function ChapterApp() {
  const store = useMemo(storage, [])
  const sessions = useMemo(() => new Map<string, Session>(), [])
  const session = (day: string) => {
    let s = sessions.get(day)
    if (!s) { s = createSession(chapterContent[day], store); sessions.set(day, s) }
    return s
  }
  const [active, setActive] = useState(() => {
    const saved = store.getItem(ACTIVE_KEY)
    return saved && chapterContent[saved] ? saved : missions[0].id
  })
  const [view, setView] = useState<ViewModel>(() => session(active).view())
  const [parent, setParent] = useState(false)
  const [offline, setOffline] = useState('')
  useEffect(() => { void prepareOffline(setOffline) }, [])
  // A button locked until a time (3.1: the cabin opens at 1:30): rebuild the view when the time comes
  const waitUntil = view.puzzle?.context.waitUntil
  useEffect(() => {
    if (!waitUntil) return
    const ms = Math.max(1000, Math.min(new Date(waitUntil).getTime() - Date.now() + 500, 60_000))
    const t = window.setTimeout(() => setView(session(active).view()), ms)
    return () => window.clearTimeout(t)
  }, [waitUntil, view, active])

  function switchTo(day: string, then?: (s: Session) => ViewModel) {
    store.setItem(ACTIVE_KEY, day)
    setActive(day)
    const s = session(day)
    setView(then ? then(s) : s.view())
  }

  // Every mission's state, read from its own save
  const info: MissionInfo[] = missions.map(chapter => {
    const built = Boolean(chapterContent[chapter.id])
    if (!built) return { chapter, built, progress: { solved: 0, total: 0 }, complete: false, clues: 0 }
    const v = chapter.id === active ? view : session(chapter.id).view()
    const progress = v.topBar.progress
    return { chapter, built, progress, complete: progress.total > 0 && progress.solved >= progress.total, started: !v.incomingCall, clues: v.journal.evidence.length }
  })

  const current = session(active)
  return parent ? <ParentPanel session={current} onView={setView} close={() => setParent(false)} /> :
    <>
      <ChapterView key={active} view={view} dispatch={action => setView(current.dispatch(action))} onParent={() => setParent(true)}
        revealAnswer={debug ? id => current.revealAnswer(id) : undefined}
        missions={info} activeDay={active}
        onEnterChapter={day => switchTo(day)}
        onOpenReport={day => switchTo(day, s => s.dispatch({ type: 'openMilestone' }))} />
      <footer className="ch-offline">
        <span role="status">{offline}</span>
        <button onClick={() => void prepareOffline(setOffline)}>Check offline files</button>
      </footer>
      {debug && <div className="ch-debug-spacer" aria-hidden="true" />}
      {debug && <DebugMenu missions={info} onRefresh={() => setView(session(active).view())}
        onJump={(day, end) => {
          // A jump also finishes every earlier chapter, so the campaign looks as if it had been played in order
          for (const m of info) {
            if (m.chapter.id === day) break
            if (m.built && !m.complete) session(m.chapter.id).debugComplete()
          }
          switchTo(day, s => (end === 'complete' ? s.debugComplete() : s.restart()))
        }} />}
    </>
}

/**
 * Debug menu (dev server or ?debug only): a small button in the corner. Fresh game clears every saved chapter
 * and backup, then reloads; each built chapter can be jumped to at its start or as complete.
 */
function DebugMenu({ missions, onJump, onRefresh }: { missions: MissionInfo[]; onJump: (day: string, end: 'start' | 'complete') => void; onRefresh: () => void }) {
  const [skipTime, setSkipTime] = useState(() => { try { return localStorage.getItem(SKIP_TIME_LOCKS_KEY) === '1' } catch { return false } })
  const toggleSkipTime = (on: boolean) => {
    try { if (on) localStorage.setItem(SKIP_TIME_LOCKS_KEY, '1'); else localStorage.removeItem(SKIP_TIME_LOCKS_KEY) } catch { /* storage blocked */ }
    setSkipTime(on)
    onRefresh()
  }
  const [open, setOpen] = useState(false)
  const [done, setDone] = useState('')
  const run = (label: string, action: () => void) => { action(); setDone(label); setOpen(false); window.setTimeout(() => setDone(''), 2500) }
  const wipe = () => {
    try { for (const k of Object.keys(localStorage)) if (k.startsWith('agent-z')) localStorage.removeItem(k) } catch { /* storage blocked */ }
    location.reload()
  }
  return <div className="ch-debug">
    {open && <div className="ch-debug-menu" role="menu" aria-label="Jump to">
      <p className="ch-debug-title">Jump to…</p>
      <button role="menuitem" data-testid="debug-wipe" onClick={wipe}>Fresh game (clear everything)</button>
      <label className="ch-debug-check"><input type="checkbox" data-testid="debug-skip-time" checked={skipTime}
        onChange={e => toggleSkipTime(e.target.checked)} /> Skip time locks (3.1 cabin button)</label>
      {missions.map(({ chapter, built }) => built
        ? <div key={chapter.id} className="ch-debug-chapter"><span>Chapter {chapter.day}</span>
            <button role="menuitem" data-testid={chapter.day === 1 ? 'debug-restart' : `debug-start-${chapter.day}`}
              onClick={() => run(`Jumped to Chapter ${chapter.day} start`, () => onJump(chapter.id, 'start'))}>Start</button>
            <button role="menuitem" data-testid={chapter.day === 1 ? 'debug-complete' : `debug-complete-${chapter.day}`}
              onClick={() => run(`Jumped to Chapter ${chapter.day} complete`, () => onJump(chapter.id, 'complete'))}>Complete</button>
          </div>
        : <div key={chapter.id} className="ch-debug-chapter ch-debug-off"><span>Chapter {chapter.day}</span><small>not built yet</small></div>)}
    </div>}
    {done && !open && <span className="ch-debug-done" role="status">{done}</span>}
    <button className="ch-debug-toggle" data-testid="debug-menu" aria-expanded={open} onClick={() => { setOpen(!open); setDone('') }}>Jump to…</button>
  </div>
}
