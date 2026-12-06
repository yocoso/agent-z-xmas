import { useEffect, useState } from 'react'
import chapterData from '../../content/ch01/chapter.json'
import type { Chapter } from '../contracts/chapter'
import type { ViewModel } from '../contracts/view'
import { createSession } from '../engine/session'
import { prepareOffline } from '../offline'
import { ChapterView } from './ChapterView'
import { ParentPanel } from './ParentPanel'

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
      <ChapterView view={view} dispatch={action => setView(session.dispatch(action))} onParent={() => setParent(true)} />
      <footer className="ch-offline">
        <span role="status">{offline}</span>
        <button onClick={() => void prepareOffline(setOffline)}>Check offline files</button>
      </footer>
    </>
}
