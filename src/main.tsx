import ChapterApp from './ui/ChapterApp'
import { RevealAnswer } from './RevealAnswer'
import { CallAnswer } from './CallAnswer'
import { HoldButton } from './HoldButton'
import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import schedule from '../content/campaign.json'
import { Listen, playNarration, setNarrationPace, stopAudio } from './audio'
import { available, chapter, collectedEvidence, complete, evidence, fresh, puzzleById, readSave, reduce, type Room, type Save } from './engine'
import { Manual, PuzzleView } from './PuzzleView'
import { prepareOffline } from './offline'
import './style.css'

const key = 'agent-z.case.v1'
const itineraryDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const symbols: Record<string, string> = {
  computer: '▣', bookshelf: '▤', recorder: '◉', map: '⌖',
  'answering-machine': '◉', photo: '▧', 'coast-map': '⌁', communicator: '◌', 'lab-door': '▥',
  'power-panel': 'ϟ', workbench: '▱', 'velvet-case': '◇', whiteboard: '▤', 'lab-computer': '▣',
  corkboard: '▧', 'supply-crates': '▨', console: '⌖', antenna: '△',
}
const illustratedLabels: Record<string, string> = {
  bookshelf: 'Bookshelf', computer: 'Computer', map: 'Scout map', 'coast-map': 'Coast chart',
  'lab-door': 'Lab door', photo: 'Photo', recorder: 'Recorder', 'answering-machine': 'Messages', communicator: 'HQ',
  'power-panel': 'Power panel', whiteboard: 'Whiteboard', corkboard: 'Case board',
  workbench: 'Workbench', 'velvet-case': 'Velvet case', 'lab-computer': 'Scout camera',
}

const roomInfo: Record<Room, { title: string; intro: string }> = {
  office: { title: 'Dr. Orion’s office', intro: chapter.officeIntro },
  lab: { title: 'Orion’s laboratory', intro: 'Daylight spills over Orion’s workbench. You can read the whiteboard in daylight. Use the power panel when you’re ready to bring the scout computer online.' },
  base: { title: 'Research base', intro: 'You are looking through the virtual scout’s camera. The antenna is silent. The crates and route console are within reach.' },
}
const equipment: Record<string, string> = {
  'scout-access': 'Virtual scout access',
  'cipher-manual': 'Cipher manual',
  'endeavour-lead': 'Endeavour lead',
}

function load() {
  try {
    const raw = localStorage.getItem(key)
    return { save: raw ? readSave(raw) : fresh(), warning: '' }
  } catch {
    return { save: fresh(), warning: 'Saved progress could not be read. You can import a backup in Parent controls.' }
  }
}

type Panel = 'journal' | 'itinerary' | 'parent'
type Action = Parameters<typeof reduce>[1]

function App() {
  const [initial] = useState(load)
  const [save, setSave] = useState(initial.save)
  const current = useRef(save)
  const [warning, setWarning] = useState(initial.warning)
  const [offline, setOffline] = useState('Checking offline files…')
  const [panel, setPanel] = useState<Panel>()
  const [pace, setPace] = useState(1)
  const [briefingPlaybackFailed, setBriefingPlaybackFailed] = useState(false)
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState<{ action: Action; label: string }>()
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  const firstRender = useRef(true)
  const object = chapter.objects.find(item => save.scene === `object:${item.id}`)
  const puzzle = object?.puzzleId ? puzzleById.get(object.puzzleId) : undefined
  const found = chapter.puzzles.filter(item => save.notes[item.id]?.status)
  const gathered = collectedEvidence(save)
  const observations = evidence.filter(item => gathered.some(card => card.id === item.id))
  const room: Room = save.scene === 'lab' || save.scene === 'base' ? save.scene : object?.room ?? 'office'
  const roomScene = save.scene === 'office' || save.scene === 'lab' || save.scene === 'base'
  const roomTitle = roomInfo[room].title
  const objectLocked = Boolean(object?.requires && !save.notes[object.requires]?.status)
  const backLabel = room === 'office' ? 'Back to the office' : room === 'lab' ? 'Back to the lab' : 'Back to the base'
  const roomIntro = room === 'lab' && save.notes['lab-power']?.status
    ? 'Power is back. Follow Orion’s signal notes on the whiteboard, or use the computer to connect to the scout.'
    : roomInfo[room].intro

  useEffect(() => {
    window.speechSynthesis?.getVoices()
    void prepareOffline(setOffline)
  }, [])
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return }
    heading.current?.focus()
    window.scrollTo(0, 0)
  }, [save.scene])
  useEffect(() => {
    if (panel && !dialog.current?.open) dialog.current?.showModal()
  }, [panel])
  useEffect(() => {
    const pauseWhenHidden = () => { if (document.hidden) stopAudio() }
    document.addEventListener('visibilitychange', pauseWhenHidden)
    return () => document.removeEventListener('visibilitychange', pauseWhenHidden)
  }, [])

  function dispatch(action: Action) {
    const before = current.current
    const next = reduce(before, action)
    if (next === before) return
    if (before.scene !== next.scene) stopAudio()
    if (next.scene === 'incoming-call') {
      dialog.current?.close()
      setPanel(undefined)
    }
    current.current = next
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setWarning('')
    } catch {
      setWarning('Progress could not be saved on this device. Export a backup in Parent controls.')
    }
    setSave(next)
  }

  function open(next: Panel) {
    stopAudio()
    opener.current = document.activeElement as HTMLElement
    setNotice('')
    setPending(undefined)
    setPanel(next)
  }

  function close() {
    stopAudio()
    dialog.current?.close()
  }

  function exportSave() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(current.current, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'agent-z-case.json'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  if (save.scene === 'incoming-call') return (
    <main className="incoming-call" aria-labelledby="incoming-title">
      <div className="call-signal" aria-hidden="true">
        <span className="call-seal">Z</span>
      </div>
      <div className="call-copy">
        <p className="call-source"><span aria-hidden="true" />Incoming transmission · Headquarters</p>
        <h1 id="incoming-title" ref={heading} tabIndex={-1}>Agent Z,<br />do you copy?</h1>
        <CallAnswer onAnswer={() => {
          dispatch({ type: 'navigate', scene: 'briefing' })
          setBriefingPlaybackFailed(false)
          playNarration('briefing', chapter.briefing, () => setBriefingPlaybackFailed(true))
        }} />
      </div>
    </main>
  )

  const title = save.scene === 'briefing' ? chapter.title : save.scene === 'paused' ? 'Mission paused' :
    save.scene === 'ending' ? 'A lead for Headquarters' : object?.label ?? roomTitle

  function renderObject(item: typeof chapter.objects[number]) {
    const linked = item.puzzleId ? puzzleById.get(item.puzzleId) : undefined
    const hasNewLead = item.id === 'bookshelf' && !save.manualFound && Boolean(save.notes['scout-route']?.status)
    const state = hasNewLead ? 'New lead' : linked && save.notes[linked.id]?.status ? '✓ Completed' :
      item.id === 'bookshelf' && save.manualFound ? '✓ Manual recovered' :
      (item.requires && !save.notes[item.requires]?.status) || (linked && !available(save, linked)) ? 'Clue needed' :
      item.destination ? 'Enter' : item.followUp ? (save.inspected.includes(item.id) ? 'Clue logged' : 'Clue') :
      save.inspected.includes(item.id) ? 'Inspected' : 'Inspect'
    const illustratedLabel = illustratedLabels[item.id]
    return <button aria-label={illustratedLabel ? `${item.label} · ${state}` : undefined}
      title={illustratedLabel ? item.label : undefined}
      className={`hotspot ${item.id} ${hasNewLead ? 'hotspot-new-lead' : state.startsWith('✓') ? 'hotspot-done' : ''}`} key={item.id}
      onClick={() => dispatch({ type: 'navigate', scene: `object:${item.id}` })}>
      <span className="object-icon" aria-hidden="true">{symbols[item.id]}</span>
      <span><strong>{illustratedLabel ?? item.label}</strong>
        {(!illustratedLabel || hasNewLead || item.followUp) && <small>{state}</small>}
        {illustratedLabel && state.startsWith('✓') && <span className="illustrated-complete" aria-hidden="true">✓</span>}
      </span>
    </button>
  }

  return <>
    <header className="masthead">
      <div className="identity"><span className="seal" aria-hidden="true">Z</span><div><strong>AGENT Z</strong>
        <small>THE VOYAGER CONSPIRACY</small></div></div>
      <nav aria-label="Mission tools">
        <button className="masthead-icon" type="button" aria-label="Journal" title="Journal" onClick={() => open('journal')}>
          <span className="journal-icon" aria-hidden="true" />
          {found.length + observations.length > 0 && <span className="journal-count" aria-hidden="true">{found.length + observations.length}</span>}
        </button>
        <button className="masthead-icon" type="button" aria-label="Itinerary" title="Itinerary" onClick={() => open('itinerary')}>
          <span className="itinerary-icon" aria-hidden="true" />
        </button>
        {save.scene !== 'paused' && <button className="mission-pause" type="button" aria-label="Pause mission" title="Pause mission"
          onClick={() => dispatch({ type: 'pause' })}><span className="pause-symbol" aria-hidden="true" /></button>}
        <HoldButton onHold={() => open('parent')} />
      </nav>
    </header>
    <main>
      {warning && <p className="feedback" role="status">{warning}</p>}
      <section className={save.scene === 'briefing' ? 'briefing' : save.scene === 'paused' ? 'case-panel paused-file' : 'case-panel'}>
        {save.scene === 'briefing' && <div className="briefing-art" aria-hidden="true" />}
        {object && <button className="back" onClick={() => dispatch({ type: 'navigate', scene: room })}>← {backLabel}</button>}
        <p className="eyebrow">{save.scene === 'paused' ? 'HEADQUARTERS / CASE FILE' : save.scene === 'briefing' ? 'DAY 1 / HQ TRANSMISSION' : object ? 'DAY 1 / OBJECT INSPECTION' : room === 'office' ? 'DAY 1 / OFFICE INVESTIGATION' : room === 'lab' ? 'DAY 1 / LABORATORY' : 'DAY 1 / SCOUT CAMERA'}</p>
        {save.scene === 'paused' && <div className="classification-stamp">Top Secret</div>}
        <h1 ref={heading} tabIndex={-1}>{title}</h1>
        {save.scene === 'briefing' && <div className="briefing-copy">
          <div className="transmission">{chapter.briefing.split('\n\n').map(line =>
            <div key={line}><p>{line}</p></div>)}</div>
          {briefingPlaybackFailed && <small role="status">Tap Play briefing to hear the transmission.</small>}
          <p className="fiction-note">Fictional mission. Real voyage.</p>
          <div className="row">
            <Listen id="briefing" text={chapter.briefing} label="Play briefing" />
            <button className="primary" onClick={() => dispatch({ type: 'navigate', scene: 'office' })}>Enter Orion’s office →</button>
          </div>
        </div>}
        {roomScene && <>
          {room !== 'office' && <button className="back" onClick={() => dispatch({ type: 'navigate', scene: room === 'base' ? 'lab' : 'office' })}>
            ← {room === 'base' ? 'Disconnect from scout camera' : 'Back to the office'}
          </button>}
          <p className="office-intro">{roomIntro} <Listen id={room + '-intro'} text={roomIntro} /></p>
          {room === 'office' && <div className="illustrated-room office" aria-label="Interactive office">
            {chapter.objects.filter(item => !item.room || item.room === 'office').map(renderObject)}
          </div>}
          {room === 'lab' && <div className={`illustrated-room laboratory ${save.notes['lab-power']?.status ? 'lab-powered' : ''}`}
            aria-label="Interactive laboratory">
            {chapter.objects.filter(item => item.room === 'lab').map(renderObject)}
          </div>}
          {room === 'base' && <div className="room-objects base-objects" aria-label={`Inspect ${roomTitle}`}>
            {chapter.objects.filter(item => item.room === 'base').map(renderObject)}
          </div>}
          {complete(save) && room !== 'base' && <button className="primary debrief" onClick={() => dispatch({ type: 'navigate', scene: 'ending' })}>Open HQ debrief →</button>}
        </>}
        {object && <>
          {object.id === 'photo' && <div className="orion-photo" role="img"
            aria-label="Framed photo of Dr. Orion holding a metal instrument with three empty sockets" />}
          {object.destination && (object.requires && !save.notes[object.requires]?.status
            ? <p>{object.destination === 'lab' ? 'HQ is still waiting for your report. The lab door stays locked.' : 'The computer needs power.'}</p>
            : <button className="primary" onClick={() => dispatch({ type: 'navigate', scene: object.destination! })}>
              {object.destination === 'lab' ? 'Enter laboratory' : 'Connect to scout camera'}
            </button>)}
          {!objectLocked && object.description && (!puzzle || !save.notes[puzzle.id]?.status) &&
            <p>{object.description} {(!puzzle || !available(save, puzzle)) && <Listen id={object.id} text={object.description} />}</p>}
          {objectLocked && !object.destination && <p>{object.id === 'antenna' ? 'The antenna is damaged. Plan a repair run at the scout console.' : 'The lab equipment is offline. Restore power at the lab panel.'}</p>}
          {object.id === 'bookshelf' && <section className="journal-entry">
            <h2>Behind the brass bookend</h2>
            {save.manualFound ? <>
              <p>A folded five-by-five grid slips out of the binder. Somebody has underlined Orion’s initials. A copy is in your journal. <Listen id="manual-found" text="A folded five-by-five grid slips out of the binder. Somebody has underlined Orion’s initials. A copy is in your journal." /></p>
              {chapter.puzzles.map(item => item.type === 'polybius' ? <Manual key={item.id} puzzle={item} /> : null)}
              <button className="primary" onClick={() => dispatch({ type: 'navigate', scene: 'office' })}>Return to office</button>
            </> : save.notes['scout-route']?.status ? <>
              <p>The scout’s note points you to the thin binder behind the brass bookend.</p>
              <button className="primary" onClick={() => dispatch({ type: 'take-manual' })}>Pull out Orion’s binder</button>
            </> :
              <p>Several bookmarks stick out of the binder. Which page was Orion saving?</p>}
          </section>}
          {observations.filter(item => item.objectId === object.id && !item.journalOnly).map(item => <article className="discovery" key={item.id}>
            {object.description && <h2>{item.title}</h2>}<p>{item.text} <Listen id={item.id} text={item.text} /></p>
          </article>)}
          {object.followUp && !objectLocked && <section className="object-next">
            <p>{object.followUp.text}</p>
            <button onClick={() => dispatch({ type: 'navigate', scene: `object:${object.followUp!.target}` })}>{object.followUp.label} →</button>
          </section>}
          {puzzle && (available(save, puzzle) ? <PuzzleView key={puzzle.id} puzzle={puzzle} save={save} dispatch={dispatch} /> :
            <div className="discovery">
              {puzzle.type === 'polybius' ? <>
                <p className="signal">{puzzle.message.map((pair, index) => <span key={index}>{pair}</span>)}</p>
                <Listen id="radio-signal" label="Listen to the number pairs"
                  text={puzzle.message.map(pair => [...String(pair)].join(', ')).join('. ')} />
                <p>Keep searching the office for a clue to the recording.</p>
              </> : <p>{puzzle.id === 'scout-route' ? 'The map is visible, but scout controls are locked. Try Orion’s computer.' :
                  puzzle.id === 'hq-report' ? 'Decode the radio recording and listen to both messages on the answering machine.' :
                  puzzle.id === 'signal-grid' ? 'Inspect the velvet case to compare its shapes with Orion’s notes.' :
                  puzzle.id === 'supply-run' ? 'Inspect the supply crates for the battery log.' :
                  'Finish the signal file and antenna repair. Check the antenna recording, the workbench sketch, and the coastline chart before you report.'}</p>}
            </div>)}
          {puzzle && save.notes[puzzle.id]?.status && <button className="primary debrief"
            onClick={() => dispatch({ type: 'navigate', scene: room })}>Return to {room} →</button>}
        </>}
        {save.scene === 'ending' && <>
          <p>{chapter.ending} <Listen id="ending" text={chapter.ending} label="Play debrief" /></p>
          {observations.filter(item => ['core-warning', 'remote-unlock', 'voyager-lead'].includes(item.id)).map(item => <article className="discovery" key={item.id}>
            <h2>{item.title}</h2><p>{item.text} <Listen id={item.id} text={item.text} /></p>
          </article>)}
          <div className="row actions">
            <button onClick={() => dispatch({ type: 'navigate', scene: 'office' })}>Return to office</button>
            <button onClick={() => open('itinerary')}>View itinerary</button>
          </div>
        </>}
        {save.scene === 'paused' && <>
          <p>Case file sealed. Resume when you’re ready, Agent Z.</p>
          <button className="primary" onClick={() => dispatch({ type: 'resume' })}>Resume mission →</button>
        </>}
      </section>
    </main>
    <dialog ref={dialog} aria-labelledby="panel-title" onClose={() => {
      stopAudio()
      setPanel(undefined)
      opener.current?.focus()
    }}>
      <div className="dialog-head"><h2 id="panel-title">{panel === 'parent' ? 'Parent controls' : panel === 'itinerary' ? 'Mission itinerary' : 'Mission journal'}</h2>
        <button aria-label="Close panel" onClick={close}>✕</button></div>
      {panel === 'journal' && <>
        <h3>Evidence</h3>
        {(found.length > 0 || observations.length > 0) && <Listen id="case-summary" label="Play evidence summary"
          text={[...observations.map(item => item.text), ...found.map(item => item.reward.text)].join(' ')} />}
        <label className="field">Agent notes<textarea rows={3} maxLength={2000} value={save.investigationNotes ?? ''}
          onChange={event => dispatch({ type: 'journal-notes', text: event.target.value })} /></label>
        {!found.length && !observations.length && <p>Inspect the office to collect evidence.</p>}
        {observations.map(item => <article className="journal-entry" key={item.id}><h4>{item.title}</h4>
          <p>{item.text} <Listen id={item.id} text={item.text} /></p></article>)}
        {found.map(item => <article className="journal-entry" key={item.id}>
          <h4>{item.reward.title ?? equipment[item.reward.id] ?? item.reward.id}</h4><p>{item.reward.text} <Listen id={item.reward.id} text={item.reward.text} /></p></article>)}
        <h3>Completed investigations</h3>
        {found.length === 0 && <p>Your completed investigations will appear here.</p>}
        {found.map(item => {
          const location = chapter.objects.find(object => object.puzzleId === item.id)
          return location && <button type="button" key={item.id} onClick={() => {
            close()
            dispatch({ type: 'navigate', scene: `object:${location.id}` })
          }}>Review {location.label.toLowerCase()}</button>
        })}
        <h3>Inventory</h3>
        {!found.some(item => item.type !== 'polybius') && <p>Your kit is empty.</p>}
        {found.some(item => item.type === 'pin-deduction') && <p>Virtual scout access</p>}
        {save.manualFound && (() => {
          const cipher = chapter.puzzles.find(item => item.type === 'polybius')
          return cipher && <Manual puzzle={cipher} />
        })()}
      </>}
      {panel === 'itinerary' && <ol className="itinerary">{schedule.chapters.map(mission => {
        const playable = mission.status === 'playable'
        const status = playable ? (complete(save) ? 'Solved' : 'Current') : 'Planned'
        return <li key={mission.id}>
          <time className="itinerary-date" dateTime={mission.date}>{itineraryDate.format(new Date(mission.date))}</time>
          <div className="itinerary-mission">
            <strong>{playable ? mission.title : 'Classified'}</strong>
            <small>{mission.context}</small>
          </div>
          <span className={`itinerary-status ${status.toLowerCase()}`}>{status}</span>
        </li>
      })}</ol>}
      {panel === 'parent' && <>
        <label className="field">Narration speed<select value={pace} onChange={event => {
          const selected = Number(event.target.value)
          setPace(selected)
          setNarrationPace(selected)
        }}><option value={0.85}>Slow</option><option value={1}>Normal</option><option value={1.15}>Fast</option></select></label>
        <p>Adult use. Skipping opens the next lead. Resetting a puzzle also resets any puzzles and rewards it unlocked.</p>
        <div className="row">
          <button onClick={() => void prepareOffline(setOffline)}>Check offline files</button>
          <button onClick={exportSave}>Export progress</button>
          <label className="button file">Import progress<input type="file" accept=".json,application/json"
            onChange={async event => {
              const input = event.currentTarget
              const file = input.files?.[0]
              input.value = ''
              if (!file) return
              try {
                if (file.size > 100_000) throw new Error('Backup too large')
                setPending({ action: { type: 'replace', save: readSave(await file.text()) }, label: 'Replace progress with this backup?' })
                setNotice('')
              } catch {
                setNotice('This file is not a valid Agent Z backup.')
              }
            }} /></label>
        </div>
        <p role="status">{offline}</p>
        {chapter.puzzles.map(item => <div className="parent-row" key={item.id}>
          <strong>{chapter.objects.find(entry => entry.puzzleId === item.id)?.label}</strong>
          <div className="row">
            <button disabled={!available(save, item) || Boolean(save.notes[item.id]?.status)}
              onClick={() => setPending({ action: { type: 'skip', id: item.id }, label: 'Skip this puzzle and release its reward?' })}>Skip</button>
            <button disabled={!save.notes[item.id]}
              onClick={() => setPending({ action: { type: 'reset', id: item.id }, label: 'Reset this puzzle and its linked progress?' })}>Reset</button>
          </div>
          <RevealAnswer puzzle={item} label={chapter.objects.find(entry => entry.puzzleId === item.id)?.label ?? item.id} />
        </div>)}
        <button className="danger" onClick={() => setPending({ action: { type: 'replace', save: fresh() }, label: 'Start over and erase this case’s progress?' })}>Reset entire case</button>
        {pending && <aside className="hint" role="group" aria-label="Confirm change"><p>{pending.label}</p><div className="row">
          <button className="primary" onClick={() => {
            dispatch(pending.action)
            setPending(undefined)
            setNotice('Progress updated.')
          }}>Confirm</button><button onClick={() => setPending(undefined)}>Cancel change</button>
        </div></aside>}
        {notice && <p role="status">{notice}</p>}
      </>}
    </dialog>
  </>
}

const root = createRoot(document.getElementById('root')!)
async function renderRoute() {
  if (import.meta.env.DEV && window.location.hash === '#fixtures') {
    const { default: FixtureGallery } = await import('./ui/FixtureGallery')
    if (window.location.hash === '#fixtures') root.render(<FixtureGallery />)
    return
  }
  root.render(window.location.hash === '#prototype' ? <App /> : <ChapterApp />)
}
window.addEventListener('hashchange', () => void renderRoute())
void renderRoute()
