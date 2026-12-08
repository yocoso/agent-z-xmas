/**
 * Chapter 7 puzzle widgets: the sea observation card (7.1) and the reef model (7.2). They draw what the engine says
 * (stage, context.reef) and send drafts and events back; no checking, plans or dialogue here.
 */
import type { ObservationPuzzle, ReefSimPuzzle } from '../contracts/chapter'
import type { Drafts, PublicPuzzle, PuzzleWidgetProps } from '../contracts/view'
import registry from '../../content/assets.json'
import { Avatar } from './Avatar'

type Base = Omit<PuzzleWidgetProps, 'view'> & { view: PuzzleWidgetProps['view'] }

const pictures = import.meta.glob<string>('../assets/ch07/*.webp', { eager: true, query: '?url', import: 'default' })
const pictureOf = (id: string) => {
  const file = (registry.assets as { id: string; file?: string | null }[]).find(a => a.id === id)
  return { url: file?.file ? pictures[file.file.replace(/^src\//, '../')] : undefined }
}

export function Observation({ view, onDraft }: Base) {
  const puzzle = view.puzzle as PublicPuzzle<ObservationPuzzle>
  const draft = view.draft as Drafts['observation']
  if (view.context.stage === 'visit') return <div className="ch-stack ch-fc">
    <article className="ch-fc-visit" aria-label="Question">
      <h3><Avatar speaker="NOVA" /> {puzzle.visit.question}</h3>
      <div className="ch-fc-visit-options" role="group">
        {puzzle.visit.options.map(o => <button key={o.id} type="button" data-testid={`visit-${o.id}`} className="ch-fc-visit-option"
          onClick={() => onDraft({ ...draft, visit: o.id })}>{o.label}</button>)}
      </div>
    </article>
  </div>

  const reef = draft.visit === puzzle.picture.option ? pictureOf(puzzle.picture.asset) : null
  const toggle = (q: string, o: string) => {
    const now = draft.picks[q] ?? []
    onDraft({ ...draft, picks: { ...draft.picks, [q]: now.includes(o) ? now.filter(x => x !== o) : [...now, o] } })
  }
  return <div className="ch-stack ch-sea">
    {reef && <figure className="ch-sea-reef" aria-label="The Compass's reef picture">
      {reef.url ? <img src={reef.url} alt="A reef under the sea" /> : <figcaption>The reef picture is not drawn yet.</figcaption>}
    </figure>}
    {puzzle.questions.map(q => <fieldset key={q.id} className="ch-sea-question">
      <legend>{q.label}</legend>
      <div className="ch-sea-options">
        {q.options.map(o => <button key={o.id} type="button" data-testid={`pick-${o.id}`} disabled={view.context.stage === 'done'} className="ch-sea-option"
          aria-pressed={(draft.picks[q.id] ?? []).includes(o.id)} onClick={() => toggle(q.id, o.id)}>{o.label}</button>)}
      </div>
    </fieldset>)}
    {view.context.stage !== 'done' && <p className="ch-ev-help">You can pick more than one answer.</p>}
  </div>
}

export function ReefSim({ view, onDraft, onEvent }: Base) {
  const puzzle = view.puzzle as PublicPuzzle<ReefSimPuzzle>
  const draft = view.draft as Drafts['reef-sim']
  const reef = view.context.reef!
  const stage = view.context.stage
  const top = Math.max(...Object.values(puzzle.plans).flatMap(p => p.days.flat()))
  const toggle = (id: string) => onDraft({ ...draft, rules: draft.rules.includes(id) ? draft.rules.filter(r => r !== id) : [...draft.rules, id] })
  return <div className="ch-stack ch-reef">
    <article className="ch-reef-model" aria-label="Reef model">
      <h3>REEF MODEL</h3>
      <ul className="ch-reef-eats">{[...new Set(puzzle.eats.map(e => e.text))].map(t => <li key={t}>{t}</li>)}</ul>
    </article>
    <article className="ch-reef-goal" aria-label="Goal card">
      <p className="ch-reef-goal-label">Goal</p>
      <p className="ch-reef-goal-text" data-testid="reef-goal">{puzzle.reefGoal}</p>
      {reef.plan && <p className="ch-reef-plan" data-testid="reef-plan">{puzzle.plans[reef.plan].text}</p>}
    </article>
    <section className="ch-reef-chart" aria-label={`Day ${reef.day} of ${reef.last}`}>
      <h3 data-testid="reef-day">Day {reef.day} <small>of {reef.last}</small></h3>
      <div className="ch-reef-bars">
        {puzzle.species.map((sp, i) => {
          const low = reef.below.includes(sp.id)
          return <div key={sp.id} className={low ? 'ch-reef-bar ch-reef-low' : 'ch-reef-bar'} data-testid={`bar-${sp.id}`}>
            <div className="ch-reef-track">
              <span className="ch-reef-fill" style={{ height: `${(reef.counts[i] / top) * 100}%` }} />
              <span className="ch-reef-safe" style={{ bottom: `${(sp.safe / top) * 100}%` }} aria-hidden="true" />
            </div>
            <b>{reef.counts[i]}</b>
            <span className="ch-reef-species">{sp.label}</span>
            <small>safe line {sp.safe}</small>
            <small className="ch-reef-below">{low && 'Below'}</small>
          </div>
        })}
      </div>
      <p className="ch-ev-help">The line on each bar is its safe line. A red bar is below it.</p>
      {stage === 'run' && <div className="ch-reef-days">
        <button type="button" className="ch-reef-day" data-testid="next-day" onClick={() => onEvent(`p.${puzzle.id}.next`)}>Next day ›</button>
        <button type="button" className="ch-reef-day" data-testid="skip-days" onClick={() => onEvent(`p.${puzzle.id}.skip`)}>Skip to day {reef.last}</button>
      </div>}
    </section>
    {reef.rulesOpen && <fieldset className="ch-reef-rules" disabled={stage !== 'rules'}>
      <legend>Give NOVA rules to follow in its plan</legend>
      <p className="ch-ev-help">Pick one or more rules, then press Update rules.</p>
      {puzzle.rules.map((r, i) => <button key={r.id} type="button" data-testid={`rule-${r.id}`} className="ch-reef-rule"
        aria-pressed={draft.rules.includes(r.id)} onClick={() => toggle(r.id)}><b>{i + 1}</b>{r.text}</button>)}
    </fieldset>}
  </div>
}
