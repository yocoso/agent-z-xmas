import { useEffect, useRef, useState, type CSSProperties } from 'react'
import registry from '../../content/assets.json'
import campaign from '../../content/campaign.json'
import type { Action, ViewModel } from '../contracts/view'
import { pauseNarration, resumeNarration, enableNarrationFromGesture, isNarrating, playNarration, stopAudio, toggleNarration, useNarrationState } from '../audio'
import { HoldButton } from '../HoldButton'
import { Avatar, ToolIcon } from './Avatar'
import { MissionBriefing, todayIso } from './BriefingArt'
import { MissionComplete } from './MissionComplete'
import { MissionTimeline } from './MissionTimeline'
import type { MissionInfo } from './chapters'
import { CipherTable, hasCipherReference, Widgets } from './Widgets'
import { binderGrid, getCloseup, getItem, projectLog } from './closeups'
import { useDialogueReview } from './dialogueReview'
import './chapter.css'

const assets = new Map(registry.assets.map(asset => [asset.id, asset]))
/** Each new alarm on the Crisis board looks different: its own sign and alert words, like a real alarm system. */
const TASK_ALARM: Record<string, [string, string]> = {
  '10.1': ['🌞', 'SOLAR STORM'], '10.2': ['⚡', 'POWER FAILURE'], '10.3': ['🛡️', 'SHIELD ALERT'], '10.4': ['⏱️', 'CREWS WAITING'],
  '10.5': ['📻', 'SIGNAL LOST'], '10.6': ['🏗️', 'PLANS LOST'], '10.7': ['🔐', 'TAKEOVER ALERT'], '10.8': ['🌩️', 'STORM ARRIVING'],
}
const pictures = import.meta.glob<string>(['../assets/ch01/*.webp', '../assets/ch02/*.webp', '../assets/ch03/*.webp', '../assets/ch04/*.webp', '../assets/ch05/*.webp', '../assets/ch06/*.webp', '../assets/ch07/*.webp', '../assets/ch08/*.webp', '../assets/ch10/*.webp', '../office-modern.webp'], {
  eager: true, query: '?url', import: 'default',
})

function picture(id: string) {
  const file = assets.get(id)?.file
  return file ? pictures[file.replace(/^src\//, '../')] : undefined
}

type Card = { id?: string; title: string; text?: string; asset?: string }

function AssetCard({ id, title, text, asset }: Card) {
  const isProjectLog = id ? id === projectLog?.id : title === projectLog?.title
  const thumbnail = asset === 'art.roster' || isProjectLog
  const url = asset ? picture(asset) : isProjectLog ? pictures['../assets/ch01/project-log.webp'] : undefined
  const overlay = !!url && !!text && (asset === 'art.photo.back' || asset === 'art.card')
  return <figure className={`ch-card${overlay ? ' ch-card-overlay' : ''}${thumbnail ? ' ch-card-evidence-thumb' : ''}`}>
    {url && <div className="ch-card-image"><img src={url} alt="" />
      {overlay && <p>{text}</p>}
    </div>}
    <figcaption><strong>{title}</strong>{text && !overlay && <p>{text}</p>}</figcaption>
  </figure>
}

function Office({ scene, dispatch, allDone }: Pick<ViewModel, 'scene'> & { dispatch: (a: Action) => void; allDone?: boolean }) {
  const labelledScene = ['art.hall', 'art.port', 'art.cabin', 'art.harbour', 'art.oldtown', 'art.bay'].includes(scene.art)
  const hotspots = scene.hotspots.filter(h => h.status !== 'hidden' && h.id !== 'summary')
  function control(h: typeof hotspots[number]) {
    const rect = assets.get(h.asset)?.rect as { x: number; y: number; w: number; h: number } | null
    if (!rect) return null
    const style = {
      '--spot-x': `${rect.x + rect.w / 2}%`, '--spot-y': `${rect.y + rect.h / 2}%`,
      '--spot-w': `${rect.w}%`, '--spot-h': `${rect.h}%`,
    } as CSSProperties
    // The car's Crisis board: an alarm for each new emergency; once every task is done it shows ALL CLEAR and stops flashing
    const crisisBoard = h.id === 'board' && scene.art === 'art.car'
    const clear = crisisBoard && allDone
    return <button key={h.id} className={`hotspot hotspot-${h.status} ${h.attention && !clear ? 'hotspot-new-lead' : ''} ${clear ? 'hotspot-clear' : ''} ch-${h.id}`}
      style={style} data-testid={`hotspot-${h.id}`} aria-label={h.label} title={h.label}
      onClick={() => dispatch({ type: 'tapHotspot', id: h.id })}>
      {labelledScene ? <span className="ch-hall-label">{h.label}</span> : h.label}{h.status === 'done' && <span aria-label="Done">✓</span>}{clear ? <span className="ch-clear" data-testid="board-clear" aria-label="All clear"><b aria-hidden="true">✅</b><strong>ALL CLEAR</strong><em>Everyone is safe</em></span>
        : h.attention && (crisisBoard
        ? (([sign, words]) => <span className="ch-alarm" aria-label={`Emergency: ${words.toLowerCase()}`} data-testid="board-alarm" data-task={h.task?.id}>
            <b aria-hidden="true">{sign}</b><strong>EMERGENCY</strong><em>{words}</em></span>)((h.task && TASK_ALARM[h.task.id]) ?? ['⚠', 'NEW ALERT'])
        : <span aria-label="New">•</span>)}
    </button>
  }
  return <>
    {scene.art !== 'art.car' && <p className="ch-office-pan">Swipe to look around</p>}
    <div className="ch-office-scroll" role="region" aria-label="Scene illustration" tabIndex={0}>
      <div data-art={scene.art} className={`illustrated-room ch-office${labelledScene ? ' ch-hall' : ''}`} style={{ '--room-art': `url("${picture(scene.art)}")` } as CSSProperties}>
        {hotspots.map(control)}
      </div>
    </div>
  </>
}

export function ChapterView({ view, dispatch, preview = false, onParent, revealAnswer, missions = [], activeDay, onEnterChapter, onOpenReport }: {
  view: ViewModel
  dispatch: (a: Action) => void
  preview?: boolean
  onParent?: () => void
  /** Every mission and the one being played (from ChapterApp); the gallery leaves them out. */
  missions?: MissionInfo[]
  activeDay?: string
  onEnterChapter?: (day: string) => void
  onOpenReport?: (day: string) => void
  /** Debug only: the current puzzle's answer, shown under the bottom bar. */
  revealAnswer?: (puzzleId: string) => string
}) {
  const { dialogue, puzzle, closeup, rewardCards, milestone, scene, topBar } = view
  const [panel, setPanel] = useState<'journal' | 'items' | 'missions' | 'briefing'>()
  const pauseScreen = useRef<HTMLDialogElement>(null)
  const [paused, setPaused] = useState(false)
  const resumeVoice = useRef(false)
  function pause() {
    resumeVoice.current = narration.status === 'playing'
    if (resumeVoice.current) pauseNarration()
    pauseScreen.current?.showModal()
    setPaused(true)
  }
  function resume() {
    pauseScreen.current?.close()
    setPaused(false)
    if (resumeVoice.current) resumeNarration()
    resumeVoice.current = false
  }
  // Which mission's briefing is open (from the mission list)
  const [briefing, setBriefing] = useState(1)
  const [sound, setSound] = useState(false)
  const [status, setStatus] = useState('')
  const timer = useRef<number>()
  const current = useRef(dispatch)
  current.current = dispatch
  const line = dialogue.current
  const review = useDialogueReview(view)
  const liveLine = review.liveOnScreen || dialogue.choices.length ? line : null
  const displayedLine = review.line ?? liveLine ?? review.lastLine ?? review.fallbackLine
  const chapterId = view.chapterId
  const hasChapterNarration = chapterId === 'ch01' || chapterId === 'ch02' || chapterId === 'ch03' || chapterId === 'ch04' || chapterId === 'ch05' || chapterId === 'ch06' || chapterId === 'ch07' || chapterId === 'ch08' || chapterId === 'ch09' || chapterId === 'ch10'
  const incomingLineId = hasChapterNarration ? `${chapterId}-incoming-call` : 'incoming-call'
  const blocked = !!panel || !!milestone || sound || preview || !!review.line || !liveLine
  const narration = useNarrationState()

  const isTextOnly = (id: string) => chapterId === 'ch06' && id === 'l.6.1.nomatch.13'

  const recordingId = (lineId: string) => hasChapterNarration ? `${chapterId}:${lineId}` : lineId
  // The voice plays by itself, but the next line waits for the child to tap ›.
  function read(narrationLine: { id: string; text: string }) {
    if (preview || sound || isTextOnly(narrationLine.id)) return
    window.clearTimeout(timer.current)
    setStatus('')
    playNarration(recordingId(narrationLine.id), narrationLine.text, setStatus)
  }

  useEffect(() => {
    if (!preview && !panel && line && !review.liveOnScreen && !dialogue.choices.length) {
      current.current({ type: 'dialogueEnded', lineId: line.id })
    }
  }, [line?.id, review.liveOnScreen, dialogue.choices.length, preview, panel])

  useEffect(() => {
    setStatus('')
    if (liveLine && (hasChapterNarration || topBar.mode === 'listen' || dialogue.fullScreen) && !blocked && !dialogue.browsing) read(liveLine)
    return () => {
      window.clearTimeout(timer.current)
      if (!preview) stopAudio()
    }
  }, [line?.id, line?.text, blocked, dialogue.browsing, topBar.mode, chapterId, hasChapterNarration])

  const greeting = view.incomingCall?.greeting
  useEffect(() => {
    if (!greeting || preview) return
    playNarration(hasChapterNarration ? `${chapterId}:${incomingLineId}` : incomingLineId, greeting, setStatus)
    return () => stopAudio()
  }, [greeting, preview, chapterId, hasChapterNarration, incomingLineId])

  const hasMarks = puzzle?.puzzle.type === 'pin-deduction' && (() => {
    const draft = puzzle.draft as { marks: Record<string, string>; positions: Record<string, string[]> }
    return Object.values(draft.marks).some(mark => mark !== 'unknown') || Object.values(draft.positions).some(digits => digits.length)
  })()
  const busy = useRef(false)
  const puzzleId = puzzle?.puzzle.id
  const stage = puzzle?.context.stage
  useEffect(() => {
    if (preview || paused || panel || hasMarks || !(puzzleId === '1.2' || puzzleId === '1.3' && stage === 'challenge')) return
    let id: number
    function idle() {
      if (busy.current || document.hidden) { id = window.setTimeout(idle, 500); return }
      current.current({ type: 'event', name: `puzzle.idle:${puzzleId}:30` })
    }
    id = window.setTimeout(idle, 30_000)
    return () => window.clearTimeout(id)
  }, [puzzleId, stage, hasMarks, preview, panel, paused])

  const choices = dialogue.choices.map(choice => <button key={choice.id}
    className={dialogue.fullScreen ? 'call-answer' : 'primary'} data-testid={`choice-${choice.id}`}
    onClick={() => dispatch({ type: 'choose', optionId: choice.id })}>{choice.label}</button>)

  // › moves to the next line; on the last line it finishes the conversation (needed without narration, e.g. to
  // reach the chapter-end page after the final reveal). The finished line stays on screen as the last line.
  const canAdvance = !!liveLine && !choices.length
  const canGoForward = review.line ? review.canForward : canAdvance

  function nextDialogue() {
    if (review.line && review.canForward) review.forward()
    else if (!review.line && liveLine && !choices.length) {
      dispatch(dialogue.canForward ? { type: 'dialogueForward' } : { type: 'dialogueEnded', lineId: liveLine.id })
    }
  }

  function playLineButton(narrationLine: { id: string; text: string }) {
    if (isTextOnly(narrationLine.id)) return null
    const playing = isNarrating(narration, recordingId(narrationLine.id), narrationLine.text) && narration.status === 'playing'
    const name = playing ? 'Pause' : 'Play this line'
    return <button type="button" className="ch-dialogue-play" data-testid="dialogue-replay"
      aria-label={name} title={name} aria-pressed={playing} disabled={preview || sound}
      onClick={() => toggleNarration(recordingId(narrationLine.id), narrationLine.text, () => read(narrationLine))}>{playing ? '❚❚' : '▶'}</button>
  }

  const dialogueArrows = <span className="ch-review-buttons" role="group" aria-label="Dialogue on this screen">
    <button type="button" data-testid="dialogue-back" aria-label="Previous line"
      disabled={dialogue.fullScreen ? !dialogue.canBack : !review.canBack}
      onClick={() => dialogue.fullScreen ? dispatch({ type: 'dialogueBack' }) : review.back()}>‹</button>
    <button type="button" data-testid="dialogue-forward" aria-label="Next line"
      disabled={!canGoForward}
      onClick={nextDialogue}>›</button>
  </span>

  if (view.incomingCall && !preview) return <main className="incoming-call ch-opening ch-ringing" aria-labelledby="ch-call-title">
    <div className="call-signal"><Avatar speaker="HQ" size="large" /></div>
    <div className="call-copy"><p className="call-source"><span aria-hidden="true" />Incoming call · {view.incomingCall.caller}</p>
      <h1 id="ch-call-title">{view.incomingCall.greeting}{' '}
        {playLineButton({ id: incomingLineId, text: view.incomingCall.greeting })}
      </h1>
      {status && <p role="status">{status}</p>}
      <button type="button" className="call-answer" data-testid="answer-call"
        onClick={() => { enableNarrationFromGesture(); dispatch({ type: 'answerCall' }) }}>
        <span className="call-microphone" aria-hidden="true" />Answer
      </button>
    </div>
  </main>

  if (view.incomingCall && preview) return <main className="incoming-call ch-opening ch-ringing">
    <div className="call-signal"><Avatar speaker="HQ" size="large" /></div>
    <div className="call-copy"><p className="call-source">Incoming call · {view.incomingCall.caller}</p>
      <h1>{view.incomingCall.greeting}</h1><button className="call-answer" disabled>Agent Z, receiving</button></div>
  </main>

  if (dialogue.fullScreen && line && !panel) return <main className="incoming-call ch-opening">
    <div className="call-signal"><Avatar speaker={line.speaker} size="large" /></div>
    <div className="call-copy"><div className="call-source">{line.speaker} · on the line</div>
      <p className="ch-call-line">{line.text} {playLineButton(line)}{dialogueArrows}</p>
      {status && <p role="status">{status}</p>}{choices}
      {/* The ending call (Chapter 9): its last line opens the chapter-end page */}
      {dialogue.opensReport && <button type="button" className="call-answer" data-testid="open-report"
        onClick={() => dispatch({ type: 'dialogueEnded', lineId: line.id })}>See the mission report</button>}
    </div>
  </main>

  const cards = panel === 'journal' ? view.journal.evidence : view.journal.items
  const activeIndex = Math.max(0, campaign.chapters.findIndex(c => c.id === activeDay))
  const activeChapter = campaign.chapters[activeIndex]
  const projectLines = closeup?.asset === 'art.project' ? closeup.lines : undefined
  const labelArt = closeup?.lines?.length && ['art.tag', 'art.drawer', 'art.boat'].includes(closeup.asset)
    ? picture(closeup.asset) : undefined
  const cabinExhibit = closeup?.asset === 'art.program' ? 'program'
    : closeup?.asset === 'art.relayscreen' ? 'relay' : undefined
  const cabinExhibitArt = cabinExhibit && closeup && picture(closeup.asset)
  const exhibitArt = closeup && (projectLines || closeup.asset === 'art.badges' || closeup.asset === 'art.timeline' || closeup.asset === 'art.archive')
    ? picture(closeup.asset) : undefined
  const exhibitStyle = exhibitArt ? { '--exhibit-art': `url("${exhibitArt}")` } as CSSProperties : undefined
  const nextChapter = campaign.chapters[activeIndex + 1]
  const briefed = campaign.chapters[briefing]
  const showOffice = !panel && !puzzle && !closeup && !view.review && !rewardCards.length && !milestone
  const summary = showOffice && scene.hotspots.find(h => h.id === 'summary' && h.status !== 'hidden')
  return <div className={showOffice ? 'ch-shell ch-shell-office' : 'ch-shell'}>
    <header className="masthead">
      <div className="identity">
        <button type="button" className="masthead-icon ch-back" data-testid="back" aria-label="Back" title="Back" disabled={!panel && !puzzle && !closeup && !view.review}
          onClick={() => panel ? setPanel(undefined) : dispatch({ type: 'back' })}><ToolIcon name="back" /></button>
        {panel === 'briefing' && briefed
          // Looking at a mission's briefing: the top bar shows that mission
          ? <button type="button" className="ch-mission-button ch-mission-button-next" data-testid="missions"
              aria-label={`Missions. Mission ${briefed.day}, ${briefed.title}, not open yet`} onClick={() => setPanel('missions')}>
              <strong>{briefed.title}</strong>
              <small><span>Mission {briefed.day} · Not open yet</span></small>
            </button>
          : <button type="button" className="ch-mission-button" data-testid="missions" aria-pressed={panel === 'missions'}
              aria-label={`Missions. Mission ${activeChapter.day}, ${topBar.progress.solved} of ${topBar.progress.total} puzzles solved`}
              onClick={() => setPanel(panel === 'missions' ? undefined : 'missions')}>
              <strong>{topBar.title}</strong>
              <small><span>Mission {activeChapter.day} · {topBar.progress.solved}/{topBar.progress.total}</span>
                <progress max={topBar.progress.total} value={topBar.progress.solved} aria-hidden="true" /></small>
            </button>}
      </div>
      <nav aria-label="Mission tools" className="ch-tools">
        <button className="masthead-icon" aria-label={topBar.journalNew > 0 ? `Journal, ${topBar.journalNew} new` : 'Journal'}
          aria-pressed={panel === 'journal'} onClick={() => { dispatch({ type: 'openJournal' }); setPanel('journal') }}>
          <ToolIcon name="journal" />{topBar.journalNew > 0 && <span className="journal-count">{topBar.journalNew}</span>}
        </button>
        <button className="masthead-icon" aria-label={topBar.itemsAlert ? 'Items, something to open' : 'Items'} aria-pressed={panel === 'items'}
          data-testid="items" onClick={() => setPanel('items')}>
          <ToolIcon name="items" />{topBar.itemsAlert && <span className="items-alert" aria-hidden="true" />}
        </button>
        <button className="masthead-icon" aria-label="Pause" aria-haspopup="dialog" onClick={pause}>
          <ToolIcon name="pause" />
        </button>
      </nav>
    </header>
    {topBar.clock && <p className="ch-clock" data-tone={topBar.clock.tone} data-testid="clock"><b>{topBar.clock.time}</b><span>{topBar.clock.text}</span></p>}
    <div className="ch-zones">
      {!panel && !milestone && <section aria-label="Dialogue" className="ch-dialogue">
        <div className="ch-line" aria-live="polite">
          {(displayedLine || review.canBack) && <>
            {displayedLine && <b data-speaker={displayedLine.speaker}><Avatar speaker={displayedLine.speaker} />{displayedLine.speaker}</b>}
            {!review.line && dialogue.hintLevel && <small>Hint {dialogue.hintLevel}</small>}
            <p>{displayedLine?.text}{' '}{displayedLine && playLineButton(displayedLine)}{dialogueArrows}</p>
          </>}
        </div>
        {status && <p role="status">{status}</p>}
        {!review.line && !!choices.length && <div className="row">{choices}</div>}
        {!review.line && liveLine && dialogue.opensReport && <div className="row">
          <button type="button" className="primary" data-testid="open-report"
            onClick={() => dispatch({ type: 'dialogueEnded', lineId: liveLine.id })}>See the mission report</button>
        </div>}
        {summary && <div className="ch-line ch-summary-entry">
          {displayedLine?.speaker !== 'NOVA' && <b data-speaker="NOVA"><Avatar speaker="NOVA" />NOVA</b>}
          <div className="row">
            <button type="button" className="primary" data-testid={`hotspot-${summary.id}`}
              onClick={() => dispatch({ type: 'tapHotspot', id: summary.id })}>{summary.label}</button>
          </div>
        </div>}
      </section>}
      <main className={showOffice ? 'ch-main ch-main-office' : 'ch-main'} onPointerDown={() => { busy.current = true }}
        onPointerUp={() => { busy.current = false }} onPointerCancel={() => { busy.current = false }}
        onPointerLeave={() => { busy.current = false }}>
        {panel === 'missions' ? <MissionTimeline missions={missions} activeDay={activeChapter.id}
          onOpen={(index, state) => {
            const chapter = campaign.chapters[index]
            if (state === 'active') { setPanel(undefined); return }
            if (state === 'solved') {
              setPanel(undefined)
              if (index === activeIndex) dispatch({ type: 'openMilestone' })
              else onOpenReport?.(chapter.id)
              return
            }
            // The next mission: on its day and built, or already started (the player went back to an earlier one), enter it;
            // otherwise show its briefing
            if (missions[index]?.built && (todayIso() >= chapter.date || missions[index].started) && onEnterChapter) { setPanel(undefined); onEnterChapter(chapter.id); return }
            setBriefing(index)
            setPanel('briefing')
          }} />
        : panel === 'briefing' && briefed ? <section className="ch-briefing-panel">
          <MissionBriefing chapter={briefed} objective={briefed.briefing ?? ''} />
          <button className="primary" onClick={() => setPanel('missions')}>Back to missions</button>
        </section> : panel ? <section className="ch-journal"><h2>{panel === 'journal' ? 'Journal' : 'Items'}</h2>
          {cards.length ? cards.map(card => <div key={card.id} className={card.opens ? 'ch-item-open' : undefined}><AssetCard {...card} />
            {card.opens && <button className="primary" data-testid={`open-${card.id}`} onClick={() => { setPanel(undefined); dispatch({ type: "useItem", id: card.id }) }}>Open</button>}
          </div>) : <p>{panel === 'journal' ? 'Nothing in your journal yet. Look around.' : 'No items yet.'}</p>}
        </section> : rewardCards.length ? <section aria-label="New evidence">
          {rewardCards.map((card, i) => <AssetCard key={i} {...card} />)}
          <button className="primary" data-testid="rewards-ok" onClick={() => dispatch({ type: 'acknowledgeRewards' })}>Continue</button>
        </section> : milestone ? <MissionComplete milestone={milestone} nextChapter={nextChapter}
          returnLabel={milestone.returnLabel ?? 'Back to the office'} onReturn={() => dispatch({ type: 'closeMilestone' })} />
        : view.review ? <section className="ch-review" aria-label="Solved">
          <h2>{view.review.title}</h2>
          {view.review.items.map(item => <article key={item.puzzleId} className="ch-review-item">
            <h3><span aria-hidden="true">✓</span> {item.title}</h3><p>{item.recap}</p>
          </article>)}
          <button data-testid="review-close" onClick={() => dispatch({ type: 'back' })}>Close</button>
        </section> : closeup ? <section>
          {projectLines ? null : exhibitArt || labelArt || cabinExhibitArt ? <header className="ch-archive-closeup">
            <h2>{closeup.title}</h2>{closeup.text && <p>{closeup.text}</p>}
          </header> : <AssetCard title={closeup.title} asset={closeup.asset} text={closeup.text ?? getCloseup(closeup.asset)?.text} />}
          {(closeup.grid ?? (closeup.asset === 'art.binder' ? binderGrid : undefined)) && <CipherTable grid={(closeup.grid ?? binderGrid)!} />}
          {labelArt && closeup.lines && <figure className={`ch-prop-label ch-prop-${closeup.asset.slice(4)}`}>
            <div><img src={labelArt} alt="" /><p>{closeup.lines[0]}</p></div>
            {closeup.lines.length > 1 && <figcaption>{closeup.lines.slice(1).join(' ')}</figcaption>}
          </figure>}
          {cabinExhibitArt && closeup.lines && <figure className={`ch-cabin-exhibit ch-cabin-exhibit-${cabinExhibit}`}>
            <img src={cabinExhibitArt} alt="" />
            <figcaption>
              <strong>{closeup.lines[0]}</strong>
              <ul>{closeup.lines.slice(1).map(line => <li key={line}>{line}</li>)}</ul>
            </figcaption>
          </figure>}
          {projectLines ? <article className="ch-project-file" style={exhibitStyle}>
            <h2>{projectLines[0]}</h2>
            {projectLines.slice(1, -1).map(line => <p key={line}>{line}</p>)}
            <p className="ch-project-principle"><strong>{projectLines.at(-1)}</strong></p>
          </article> : closeup.lines && !closeup.files && !labelArt && !cabinExhibitArt && <ol className="ch-closeup-lines" style={exhibitStyle}>
            {closeup.lines.map(line => <li key={line}>{line}</li>)}
          </ol>}
          {closeup.cards && <div className="ch-flip-cards" style={exhibitStyle} role="group" aria-label={closeup.title}>
            {closeup.cards.map((c, i) => <button key={c.front} type="button" data-testid={`card-${i}`}
              className={c.back ? 'ch-flip-card ch-flip-card-turned' : 'ch-flip-card'} aria-pressed={Boolean(c.back)}
              aria-label={c.back ? [c.front, c.back, c.note].filter(Boolean).join(', ') : `${c.front}, tap to turn over`}
              onClick={() => !c.back && dispatch({ type: 'flipCard', index: i })}>
              <strong>{c.front}</strong>{c.back && <span>{c.back}</span>}
            </button>)}
          </div>}
          {closeup.cards?.some(c => c.note) && <ul className="ch-flip-notes" style={exhibitStyle}>
            {closeup.cards.filter(c => c.note).map(c => <li key={c.front}><strong>{c.front} · {c.back}</strong> {c.note}</li>)}
          </ul>}
          {closeup.files && <section className="ch-archive" style={exhibitStyle} aria-label="Archive">
            <header className="ch-archive-head">
              <span className="ch-archive-light" aria-hidden="true" />
              <h3>Project Voyager archive</h3>
              <span className="ch-archive-count">{closeup.files.length} files</span>
            </header>
            {closeup.lines?.map(l => <p key={l} className="ch-archive-sub">{l}</p>)}
            <ul className="ch-archive-files" aria-label="Archive files">
              {closeup.files.map((f, i) => <li key={f.id} className="ch-archive-folder" data-tab={`FILE ${i + 1}`}><button type="button" data-testid={`file-${f.id}`}
                className={`ch-archive-file${f.attention ? ' ch-archive-file-new' : ''}${f.status === 'done' ? ' ch-archive-file-done' : ''}`}
                onClick={() => dispatch({ type: 'tapHotspot', id: f.id })}>
                <strong>{f.label}</strong>
                {f.about && <small>{f.about}</small>}
                <em className="ch-archive-stamp">{f.status === 'done' ? '✓ Done' : f.attention ? 'New' : 'Open'}</em>
              </button></li>)}
            </ul>
          </section>}
          <div className="row">{closeup.take && <button className="primary" data-testid="closeup-take" onClick={() => dispatch({ type: 'takeFromCloseup' })}>{closeup.take.label}</button>}
            {closeup.canFlip && <button data-testid="closeup-flip" onClick={() => dispatch({ type: 'flipCloseup' })}>Flip</button>}
            <button data-testid="closeup-close" onClick={() => dispatch({ type: 'closeCloseup' })}>Close</button></div>
        </section> : puzzle ? <section>
          <h2>{puzzle.puzzle.title}</h2>
          {puzzle.puzzle.goal && <p className="ch-goal">{puzzle.puzzle.goal}</p>}
          {puzzle.context.recap && <p className="ch-solved-banner" role="status" data-testid="solved-banner"><b aria-hidden="true">✓</b> {puzzle.context.recap}</p>}
          {/* NOVA explains the step first; the puzzle appears after her last line */}
          {/* 10.8's dawn plays while NOVA talks; the answer box waits for her last line */}
          {puzzle.listening && !(puzzle.puzzle.type === 'crisis' && puzzle.context.stage === 'debrief') ? <div className="ch-listen-first" data-testid="listen-first" role="status">
            <span aria-hidden="true">🎧</span><p>Listen to NOVA first.</p><small>Tap › for her next line. The puzzle appears when she is done.</small>
          </div> : <Widgets key={puzzleId} view={puzzle} mode={topBar.mode} onDraft={draft => dispatch({ type: 'draft', puzzleId: puzzle.puzzle.id, draft })}
            onSubmit={() => dispatch({ type: 'submit', puzzleId: puzzle.puzzle.id })}
            onEvent={name => dispatch({ type: 'event', name })} onSound={setSound} preview={preview} />}
        </section> : <Office scene={scene} dispatch={dispatch} allDone={topBar.progress.total > 0 && topBar.progress.solved >= topBar.progress.total} />}
      </main>
      {/* 2.3's later steps have their own controls (Ask NOVA, hold to sign, the Compass ring) */}
      {!panel && puzzle && !closeup && !rewardCards.length && !milestone && <footer className="ch-bottom">
        {revealAnswer && <details className="ch-debug-answer" key={puzzle.puzzle.id}>
          <summary data-testid="debug-answer">Answer (debug)</summary><p>{revealAnswer(puzzle.puzzle.id)}</p>
        </details>}
        {!(puzzle.puzzle.type === 'rule-table' && puzzle.context.stage !== 'rule') &&
          !(puzzle.puzzle.type === 'signal-map' && !['verify', 'settings'].includes(puzzle.context.stage ?? '')) &&
          !(puzzle.puzzle.type === 'signal-match' && puzzle.context.stage === 'selftest') &&
          !((puzzle.puzzle.type === 'field-check' || puzzle.puzzle.type === 'record-auth') && puzzle.context.stage === 'visit') &&
          !(puzzle.puzzle.type === 'observation' && puzzle.context.stage === 'visit') &&
          !(puzzle.puzzle.type === 'negotiation' && puzzle.context.stage === 'talk') &&
          !(puzzle.puzzle.type === 'caller-check' && (puzzle.context.stage === 'ask' || puzzle.context.stage === 'prove')) &&
          !(puzzle.puzzle.type === 'reef-sim' && (puzzle.context.stage === 'run' || puzzle.context.stage === 'ask')) &&
          <>
            {puzzle.submit.note && <p className="ch-submit-note" role="status" data-testid="submit-note">{puzzle.submit.note}</p>}
            <button type="button" className="ch-check" data-testid="submit" disabled={!puzzle.submit.enabled || !hasCipherReference(puzzle)}
              onClick={() => dispatch({ type: 'submit', puzzleId: puzzle.puzzle.id })}>{puzzle.submit.label}</button>
          </>}
      </footer>}
    </div>
    <dialog ref={pauseScreen} className="ch-vault" aria-label="Paused" onCancel={event => { event.preventDefault(); resume() }}>
      <div className="ch-vault-layout">
        <section className="ch-dossier">
          <div className="ch-dossier-tab">TOP SECRET · AGENT Z</div>
          <h2>CLASSIFIED</h2>
          <div className="ch-vault-band" aria-hidden="true">
            <svg viewBox="0 0 160 160" fill="none" stroke="currentColor">
              <circle cx="80" cy="80" r="77" fill="#0a2025" strokeWidth="2" />
              <circle cx="80" cy="80" r="69" strokeDasharray="1 5.02" strokeWidth="7" />
              <circle cx="80" cy="80" r="59" fill="#153d40" />
              <path d="M60 75V61a20 20 0 0 1 40 0v14" strokeWidth="8" />
              <rect x="48" y="70" width="64" height="48" rx="7" fill="currentColor" />
              <path d="M77 94a7 7 0 1 1 6 0l2 12H75Z" fill="#133539" stroke="none" />
            </svg>
          </div>
          <p>Files secured</p>
          <button className="primary" type="button" onClick={resume}>
            <span aria-hidden="true">▶</span> Resume
          </button>
        </section>
        {onParent && <div className="ch-vault-parent">
          <HoldButton onHold={onParent} />
          <span>Hold for parent settings</span>
        </div>}
      </div>
    </dialog>
  </div>
}
