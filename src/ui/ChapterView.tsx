import { useEffect, useRef, useState, type CSSProperties } from 'react'
import registry from '../../content/assets.json'
import campaign from '../../content/campaign.json'
import type { Action, ViewModel } from '../contracts/view'
import { playNarration, stopAudio } from '../audio'
import { HoldButton } from '../HoldButton'
import { CipherTable, hasCipherReference, Widgets } from './Widgets'
import { binderGrid, getCloseup, getItem } from './closeups'
import './chapter.css'

const assets = new Map(registry.assets.map(asset => [asset.id, asset]))
const pictures = import.meta.glob<string>(['../assets/ch01/*.webp', '../office-modern.webp'], {
  eager: true, query: '?url', import: 'default',
})

function picture(id: string) {
  const file = assets.get(id)?.file
  return file ? pictures[file.replace(/^src\//, '../')] : undefined
}

type Card = { title: string; text?: string; asset?: string }

function AssetCard({ title, text, asset }: Card) {
  const url = asset && picture(asset)
  const overlay = !!url && !!text && (asset === 'art.photo.back' || asset === 'art.card' || asset === 'art.roster')
  return <figure className={`ch-card ${overlay ? 'ch-card-overlay' : ''}`}>
    {url && <div className="ch-card-image"><img src={url} alt="" />
      {overlay && <p>{text}</p>}
    </div>}
    <figcaption><strong>{title}</strong>{text && !overlay && <p>{text}</p>}</figcaption>
  </figure>
}

function Office({ scene, dispatch }: Pick<ViewModel, 'scene'> & { dispatch: (a: Action) => void }) {
  const hotspots = scene.hotspots.filter(h => h.status !== 'hidden')
  function control(h: typeof hotspots[number], onArt = false) {
    const rect = assets.get(h.asset)?.rect as { x: number; y: number; w: number; h: number } | null
    const style = rect ? {
      '--spot-x': `${rect.x + rect.w / 2}%`, '--spot-y': `${rect.y + rect.h / 2}%`,
      '--spot-w': `${rect.w}%`, '--spot-h': `${rect.h}%`,
    } as CSSProperties : undefined
    if (onArt && !rect) return null
    return <button key={h.id} className={`hotspot hotspot-${h.status} ${h.attention ? 'hotspot-new-lead' : ''} ch-${h.id}`}
      style={style} data-testid={onArt ? undefined : `hotspot-${h.id}`} aria-label={h.label}
      onClick={() => dispatch({ type: 'tapHotspot', id: h.id })}>
      {h.label}{h.status === 'done' && <span aria-label="Done">✓</span>}{h.attention && <span aria-label="New">•</span>}
    </button>
  }
  return <>
    <div className="illustrated-room ch-office" style={{ '--room-art': `url("${picture(scene.art)}")` } as CSSProperties}>
      {hotspots.filter(h => h.id !== 'summary').map(h => control(h, true))}
    </div>
    <div className="ch-object-list">{hotspots.map(h => control(h))}</div>
  </>
}

export function ChapterView({ view, dispatch, preview = false, onParent }: {
  view: ViewModel
  dispatch: (a: Action) => void
  preview?: boolean
  onParent?: () => void
}) {
  const { dialogue, puzzle, closeup, rewardCards, milestone, scene, topBar } = view
  const [panel, setPanel] = useState<'journal' | 'items' | 'pause' | 'missions'>()
  const [collapsed, setCollapsed] = useState(false)
  const [sound, setSound] = useState(false)
  const [status, setStatus] = useState('')
  const timer = useRef<number>()
  const current = useRef(dispatch)
  current.current = dispatch
  const line = dialogue.current
  const blocked = !!panel || sound || preview
  const advance = !dialogue.browsing && !dialogue.choices.length

  function read() {
    if (!line || preview) return
    window.clearTimeout(timer.current)
    setStatus('')
    playNarration(line.id, line.text, setStatus, () => {
      if (advance) timer.current = window.setTimeout(() => current.current({ type: 'dialogueEnded', lineId: line.id }), 1500)
    })
  }

  useEffect(() => {
    setCollapsed(false)
  }, [line?.id])

  useEffect(() => {
    setStatus('')
    if ((topBar.mode === 'listen' || dialogue.fullScreen) && !blocked && !dialogue.browsing) read()
    return () => {
      window.clearTimeout(timer.current)
      if (!preview) stopAudio()
    }
  }, [line?.id, blocked, dialogue.browsing, topBar.mode])

  const greeting = view.incomingCall?.greeting
  useEffect(() => {
    if (!greeting || preview) return
    playNarration('incoming-call', `${greeting}`)
    return () => stopAudio()
  }, [greeting, preview])

  const hasMarks = puzzle?.puzzle.type === 'pin-deduction' && (() => {
    const draft = puzzle.draft as { marks: Record<string, string>; positions: Record<string, string[]> }
    return Object.values(draft.marks).some(mark => mark !== 'unknown') || Object.values(draft.positions).some(digits => digits.length)
  })()
  const busy = useRef(false)
  const puzzleId = puzzle?.puzzle.id
  const stage = puzzle?.context.stage
  useEffect(() => {
    if (preview || panel || hasMarks || !(puzzleId === '1.2' || puzzleId === '1.3' && stage === 'challenge')) return
    let id: number
    function idle() {
      if (busy.current || document.hidden) { id = window.setTimeout(idle, 500); return }
      current.current({ type: 'event', name: `puzzle.idle:${puzzleId}:30` })
    }
    id = window.setTimeout(idle, 30_000)
    return () => window.clearTimeout(id)
  }, [puzzleId, stage, hasMarks, preview, panel])

  const choices = dialogue.choices.map(choice => <button key={choice.id}
    className={dialogue.fullScreen ? 'call-answer' : 'primary'} data-testid={`choice-${choice.id}`}
    onClick={() => dispatch({ type: 'choose', optionId: choice.id })}>{choice.label}</button>)

  const dialogueControls = <div className="row ch-dialogue-controls">
    <button data-testid="dialogue-back" aria-label="Previous line" disabled={!dialogue.canBack}
      onClick={() => dispatch({ type: 'dialogueBack' })}>◀</button>
    <span>{dialogue.index} / {dialogue.total}</span>
    <button data-testid="dialogue-forward" aria-label="Next line" disabled={!dialogue.canForward && (!line || !!choices.length)}
      onClick={() => dialogue.canForward ? dispatch({ type: 'dialogueForward' }) : line && dispatch({ type: 'dialogueEnded', lineId: line.id })}>▶</button>
    <button data-testid="dialogue-replay" disabled={!line || sound} onClick={() => { dispatch({ type: 'dialogueReplay' }); read() }}>Replay</button>
  </div>

  if (view.incomingCall && !preview) return <main className="incoming-call ch-opening ch-ringing" aria-labelledby="ch-call-title">
    <div className="call-signal"><div className="call-seal">Z</div></div>
    <div className="call-copy"><p className="call-source"><span aria-hidden="true" />Incoming call · {view.incomingCall.caller}</p>
      <h1 id="ch-call-title">{view.incomingCall.greeting}</h1>
      <button type="button" className="call-answer" data-testid="answer-call"
        onClick={() => { stopAudio(); dispatch({ type: 'answerCall' }) }}>
        <span className="call-microphone" aria-hidden="true" />Answer
      </button>
    </div>
  </main>

  if (view.incomingCall && preview) return <main className="incoming-call ch-opening ch-ringing">
    <div className="call-copy"><p className="call-source">Incoming call · {view.incomingCall.caller}</p>
      <h1>{view.incomingCall.greeting}</h1><button className="call-answer" disabled>Agent Z, receiving</button></div>
  </main>

  if (dialogue.fullScreen && line && !panel) return <main className="incoming-call ch-opening">
    <div className="call-signal"><div className="call-seal">Z</div></div>
    <div className="call-copy"><div className="call-source">{line.speaker} · on the line</div>
      <p className="ch-call-line">{line.text}</p>
      {dialogueControls}{status && <p role="status">{status}</p>}{choices}
    </div>
  </main>

  const cards = panel === 'journal' ? view.journal.evidence : view.journal.items
  return <div className="ch-shell">
    <header className="masthead">
      <div className="identity">
        <button data-testid="back" disabled={!panel && !puzzle && !closeup}
          onClick={() => panel ? setPanel(undefined) : dispatch({ type: 'back' })}>Back</button>
        <div><strong>{topBar.title}</strong><small>{topBar.place}</small></div>
      </div>
      <nav aria-label="Mission tools">
        <button onClick={() => { dispatch({ type: 'openJournal' }); setPanel('journal') }}>
          Journal {topBar.journalNew > 0 && <span className="count">({topBar.journalNew})</span>}
        </button>
        <button onClick={() => setPanel('items')}>Items</button>
        <button onClick={() => dispatch({ type: 'setMode', mode: topBar.mode === 'look' ? 'listen' : 'look' })}>
          {topBar.mode === 'look' ? 'Listen mode' : 'Look mode'}
        </button>
        <button onClick={() => setPanel('pause')}>Pause</button>
      </nav>
    </header>
    <div className="ch-zones">
      <section aria-label="Dialogue" className="ch-dialogue">
        <div className="ch-line" aria-live="polite">
          {line && <><b data-speaker={line.speaker}>{line.speaker}</b>
            {dialogue.hintLevel && <small>Hint {dialogue.hintLevel}</small>}
            <p className={collapsed ? 'ch-collapsed' : undefined}>{line.text}</p></>}
        </div>
        {(line || dialogue.canBack) && dialogueControls}
        {puzzle?.puzzle.type === 'graph-route' && line &&
          <button onClick={() => setCollapsed(!collapsed)}>{collapsed ? 'Expand dialogue' : 'Collapse dialogue'}</button>}
        {status && <p role="status">{status}</p>}
        {!!choices.length && <div className="row">{choices}</div>}
      </section>
      <main className="ch-main" onPointerDown={() => { busy.current = true }}
        onPointerUp={() => { busy.current = false }} onPointerCancel={() => { busy.current = false }}
        onPointerLeave={() => { busy.current = false }}>
        {panel === 'missions' ? <section><h2>Missions</h2><ol className="ch-missions">
          {campaign.chapters.map((day, i) => <li key={day.id}>{day.title ?? day.context} · {i === 0 ? 'Complete' : 'Planned'}</li>)}
        </ol></section> : panel === 'pause' ? <section><h2>Paused</h2><div className="row">
          <button className="primary" onClick={() => setPanel(undefined)}>Resume</button>
          {onParent && <HoldButton onHold={onParent} />}
        </div></section> : panel ? <section><h2>{panel === 'journal' ? 'Journal' : 'Items'}</h2>
          {cards.length ? cards.map(card => <AssetCard key={card.id} {...card} />) : <p>{panel === 'journal' ? 'Nothing in your journal yet. Look around the office.' : 'No items yet.'}</p>}
        </section> : rewardCards.length ? <section aria-label="New evidence">
          {rewardCards.map((card, i) => <AssetCard key={i} {...card} />)}
          <button className="primary" data-testid="rewards-ok" onClick={() => dispatch({ type: 'acknowledgeRewards' })}>Continue</button>
        </section> : milestone ? <section className="ch-milestone">
          <h2>{milestone.title}</h2>{milestone.evidence.map(card => <AssetCard key={card.title} {...card} />)}
          <p className="ch-next">{milestone.nextMission}</p>
          <button className="primary" data-testid="milestone-continue" onClick={() => setPanel('missions')}>Back to mission list</button>
        </section> : closeup ? <section>
          <AssetCard title={closeup.title} asset={closeup.asset} text={closeup.text ?? getCloseup(closeup.asset)?.text} />
          {(closeup.grid ?? (closeup.asset === 'art.binder' ? binderGrid : undefined)) && <CipherTable grid={(closeup.grid ?? binderGrid)!} />}
          <div className="row">{closeup.take && <button className="primary" data-testid="closeup-take" onClick={() => dispatch({ type: 'takeFromCloseup' })}>{closeup.take.label}</button>}
            {closeup.canFlip && <button data-testid="closeup-flip" onClick={() => dispatch({ type: 'flipCloseup' })}>Flip</button>}
            <button data-testid="closeup-close" onClick={() => dispatch({ type: 'closeCloseup' })}>Close</button></div>
        </section> : puzzle ? <section>
          <h2>{puzzle.puzzle.title}</h2>
          <Widgets key={puzzleId} view={puzzle} mode={topBar.mode} onDraft={draft => dispatch({ type: 'draft', puzzleId: puzzle.puzzle.id, draft })}
            onSubmit={() => dispatch({ type: 'submit', puzzleId: puzzle.puzzle.id })}
            onEvent={name => dispatch({ type: 'event', name })} onSound={setSound} preview={preview} />
        </section> : <Office scene={scene} dispatch={dispatch} />}
      </main>
      {!panel && puzzle && !closeup && !rewardCards.length && !milestone && <footer className="ch-bottom">
        <button data-testid="hint" disabled={!view.bottomBar.hint} onClick={() => dispatch({ type: 'hint' })}>Hint</button>
        <button className="primary" data-testid="submit" disabled={!puzzle.submit.enabled || !hasCipherReference(puzzle)}
          onClick={() => dispatch({ type: 'submit', puzzleId: puzzle.puzzle.id })}>{puzzle.submit.label}</button>
      </footer>}
    </div>
  </div>
}
