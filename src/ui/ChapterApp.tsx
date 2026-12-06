import { useEffect, useState } from 'react'
import campaign from '../../content/campaign.json'
import chapterData from '../../content/ch01/chapter.json'
import type { Chapter } from '../contracts/chapter'
import type { ViewModel } from '../contracts/view'
import { createSession } from '../engine/session'
import { prepareOffline } from '../offline'
import { ChapterView } from './ChapterView'
import { ParentPanel } from './ParentPanel'

/** While testing: a one-tap reset in the footer. Shown on the dev server, or with ?debug in the address. */
const debug = import.meta.env.DEV || new URLSearchParams(location.search).has('debug')

export default function ChapterApp() {
  const [session] = useState(() => {
    let storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
    try { storage = window.localStorage }
    catch { storage = { getItem: () => null, setItem: () => {}, removeItem: () => {} } }
    return createSession(chapterData as unknown as Chapter, storage)
  })
  const [view, setView] = useState<ViewModel>(() => session.view())
  const [parent, setParent] = useState(false)
  const [offline, setOffline] = useState('')
  useEffect(() => { void prepareOffline(setOffline) }, [])

  return parent ? <ParentPanel session={session} onView={setView} close={() => setParent(false)} /> :
    <>
      <ChapterView view={view} dispatch={action => setView(session.dispatch(action))} onParent={() => setParent(true)}
        revealAnswer={debug ? id => session.revealAnswer(id) : undefined} />
      <footer className="ch-offline">
        <span role="status">{offline}</span>
        <button onClick={() => void prepareOffline(setOffline)}>Check offline files</button>
      </footer>
      {debug && <div className="ch-debug-spacer" aria-hidden="true" />}
      {debug && <DebugMenu onRestart={() => setView(session.restart())} onComplete={() => setView(session.debugComplete())} />}
    </>
}

/**
 * Debug menu (dev server or ?debug only): a small button in the corner opens three actions.
 * Whole game clears every saved chapter and backup, then reloads.
 */
function DebugMenu({ onRestart, onComplete }: { onRestart: () => void; onComplete: () => void }) {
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
      {campaign.chapters.map((c, i) => i === 0
        ? <div key={c.id} className="ch-debug-chapter"><span>Chapter 1</span>
            <button role="menuitem" data-testid="debug-restart" onClick={() => run('Jumped to Chapter 1 start', onRestart)}>Start</button>
            <button role="menuitem" data-testid="debug-complete" onClick={() => run('Jumped to Chapter 1 complete', onComplete)}>Complete</button>
          </div>
        : <div key={c.id} className="ch-debug-chapter ch-debug-off"><span>Chapter {i + 1}</span><small>not built yet</small></div>)}
    </div>}
    {done && !open && <span className="ch-debug-done" role="status">{done}</span>}
    <button className="ch-debug-toggle" data-testid="debug-menu" aria-expanded={open} onClick={() => { setOpen(!open); setDone('') }}>Jump to…</button>
  </div>
}
