import { todayIso } from './BriefingArt'
import type { MissionInfo } from './chapters'

const dateLabel = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' })

function opensIn(date: string) {
  const today = new Date(); const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  const days = Math.round((Date.parse(date) - start) / 86_400_000)
  return days > 1 ? `in ${days} days` : days === 1 ? 'tomorrow' : days === 0 ? 'today' : undefined
}

export type MissionState = 'solved' | 'active' | 'next' | 'classified'

/** Where each mission stands: finished ones, the first unfinished one (being played, or next), and the rest. */
export function missionStates(missions: MissionInfo[], activeDay: string): MissionState[] {
  const frontier = missions.findIndex(m => !m.complete)
  return missions.map((m, i) => (m.complete ? 'solved' : i === frontier ? (m.chapter.id === activeDay ? 'active' : 'next') : 'classified'))
}

/**
 * The mission board as a timeline. Reached missions show their title; future missions stay classified (number
 * and date only). The header shows the agent's stats (clearance, clues, puzzles).
 */
export function MissionTimeline({ missions, activeDay, onOpen }: {
  missions: MissionInfo[]
  activeDay: string
  /** Tap a row: a finished mission (its report), the one being played (back to it), or the next one. */
  onOpen: (index: number, state: MissionState) => void
}) {
  const states = missionStates(missions, activeDay)
  const complete = states.filter(s => s === 'solved').length
  const here = states.findIndex(s => s === 'active' || s === 'next')
  const clues = missions.reduce((n, m) => n + m.clues, 0)
  const puzzles = missions.reduce((n, m) => n + m.progress.solved, 0)
  return <section className="ch-board" aria-labelledby="ch-missions-title">
    <header className="ch-board-head">
      <div className="ch-board-radar" aria-hidden="true" />
      <p className="ch-board-eyebrow">Agent Z · Case files</p>
      <h2 id="ch-missions-title">Missions</h2>
      <div className="ch-board-meter" aria-label={`${complete} of ${missions.length} missions complete`}>
        {missions.map((m, i) => <span key={m.chapter.id} className={states[i] === 'solved' ? 'ch-meter-done' : i === here ? 'ch-meter-now' : undefined} />)}
      </div>
      <p className="ch-board-count">{complete} of {missions.length} missions complete</p>
      <dl className="ch-agent-stats">
        <div><dt>Clearance</dt><dd>Level {complete + 1}</dd></div>
        <div><dt>Clues</dt><dd>{clues}</dd></div>
        <div><dt>Puzzles</dt><dd>{puzzles}</dd></div>
      </dl>
    </header>
    <ol className="ch-board-files">
      {missions.map(({ chapter, progress, clues: found }, index) => {
        const state = states[index]
        const number = String(chapter.day).padStart(2, '0')
        const when = opensIn(chapter.date)
        const reached = state === 'solved' || state === 'active'
        const opensToday = todayIso() >= chapter.date
        const open = state !== 'classified'
        const label = state === 'solved' ? 'View the mission report' : state === 'active' ? 'Back to the mission' : 'Open the briefing'
        return <li key={chapter.id} className={`ch-file ch-file-${state}${open ? ' ch-file-open' : ''}`} aria-current={index === here ? 'step' : undefined}
          {...(open ? { role: 'button', tabIndex: 0, 'aria-label': `Case ${number}: ${label}`, 'data-testid': `mission-${chapter.day}`,
            onClick: () => onOpen(index, state), onKeyDown: (e: { key: string; preventDefault: () => void }) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(index, state) } } } : {})}>
          <span className="ch-file-num" aria-label={`Case ${number}`}>{number}
            {index === here && <span className="ch-here-pin" aria-hidden="true">You are here</span>}</span>
          <div className="ch-file-details">
            {reached
              ? <h3 className="ch-file-title">{chapter.title}{state === 'solved' && <> <span className="ch-file-big-stamp ch-stamp-inline">Complete</span></>}</h3>
              : state === 'next'
              ? <h3 className="ch-file-title ch-file-upcoming">{chapter.title}<small>{opensToday ? 'Open now' : 'Not open yet'}</small></h3>
              : <h3 className="ch-file-secret" aria-label={`Mission ${chapter.day}, classified`}>Classified file</h3>}
            {state === 'active' && <div className="ch-file-progress">
              <progress max={progress.total} value={progress.solved} aria-hidden="true" />
              <span>{progress.solved} of {progress.total} puzzles</span>
            </div>}
            {state === 'solved' && <p className="ch-file-facts">{progress.total} puzzles · {found} clues</p>}
            {index === here && <span className="ch-visually-hidden">You are here</span>}
          </div>
          <div className="ch-file-side">
            <time dateTime={chapter.date}>{weekday.format(new Date(chapter.date))} {dateLabel.format(new Date(chapter.date))}</time>
            {!reached && !opensToday && <span className="ch-file-when">{when ? <>Waiting to open<br /> {when}</> : 'Coming soon'}</span>}
          </div>
        </li>
      })}
    </ol>
  </section>
}
