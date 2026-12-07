/**
 * Chapter 6 puzzle widget: the old theatre (6.1: have you been there yet? then mark each of NOVA's notes right or
 * wrong against the sign). It draws what the engine says (stage) and sends drafts back; no answer checking here.
 */
import type { HistoryCheckPuzzle } from '../contracts/chapter'
import type { Drafts, PublicPuzzle, PuzzleWidgetProps } from '../contracts/view'
import { Avatar } from './Avatar'

type Base = Omit<PuzzleWidgetProps, 'view'> & { view: PuzzleWidgetProps['view'] }

export function HistoryCheck({ view, onDraft }: Base) {
  const puzzle = view.puzzle as PublicPuzzle<HistoryCheckPuzzle>
  const draft = view.draft as Drafts['history-check']

  if (view.context.stage === 'visit') return <div className="ch-stack ch-fc">
    <article className="ch-fc-visit" aria-label="Question">
      <h3><Avatar speaker="NOVA" /> {puzzle.visit.question}</h3>
      <div className="ch-fc-visit-options" role="group">
        {puzzle.visit.options.map(o => <button key={o.id} type="button" data-testid={`visit-${o.id}`} className="ch-fc-visit-option"
          onClick={() => onDraft({ ...draft, visit: o.id })}>{o.label}</button>)}
      </div>
    </article>
  </div>

  const mark = (id: string, value: 'right' | 'wrong') =>
    onDraft({ ...draft, marks: { ...draft.marks, [id]: draft.marks[id] === value ? null : value } })
  return <div className="ch-stack ch-hc">
    <article className="ch-hc-sign" aria-label="The sign by the theatre door">
      <h3>{puzzle.sign.title}</h3>
      {puzzle.sign.lines.map(line => <p key={line}>{line}</p>)}
    </article>
    <p className="ch-ev-help">Is each note right or wrong? The sign will tell you.</p>
    <ol className="ch-hc-notes" aria-label="NOVA's notes">
      {puzzle.notes.map((n, i) => <li key={n.id} className="ch-hc-note">
        <p><span className="ch-hc-num" aria-hidden="true">{i + 1}</span>{n.text}</p>
        <div className="ch-hc-marks" role="group" aria-label={`Note ${i + 1}`}>
          {(['right', 'wrong'] as const).map(value => <button key={value} type="button" data-testid={`note-${n.id}-${value}`}
            className={`ch-hc-mark ch-hc-${value}`} aria-pressed={draft.marks[n.id] === value} onClick={() => mark(n.id, value)}>
            {value === 'right' ? '✓ Right' : '✗ Wrong'}</button>)}
        </div>
      </li>)}
    </ol>
  </div>
}
