/**
 * Chapter 6 puzzle widget: the broken TIME record (6.1). Steps: the record and what to do about it, have you been to
 * the theatre yet, the field report, the two backup records, the decoder. It draws what the engine says (stage) and
 * sends drafts and events back; no answer checking here, and nothing on the matrix is highlighted for the player.
 */
import { useState } from 'react'
import type { RecordAuthPuzzle } from '../contracts/chapter'
import type { Drafts, PublicPuzzle, PuzzleWidgetProps } from '../contracts/view'
import { Avatar } from './Avatar'

type Base = Omit<PuzzleWidgetProps, 'view'> & { view: PuzzleWidgetProps['view'] }
type Draft = Drafts['record-auth']

const digitsOnly = (v: string, n: number) => v.replace(/\D/g, '').slice(0, n)

function Sign({ puzzle, draft, onDraft }: { puzzle: PublicPuzzle<RecordAuthPuzzle>; draft: Draft; onDraft: (d: Draft) => void }) {
  const open = draft.backup || draft.visit === 'picture'
  return <section className="ch-ra-backup">
    <button type="button" className="ch-ra-toggle" data-testid="backup" aria-expanded={open}
      onClick={() => onDraft({ ...draft, backup: !open, visit: draft.visit === 'picture' && open ? null : draft.visit })}>
      {open ? 'Close the backup file' : 'Open the backup file'}</button>
    {open && <article className="ch-hc-sign" aria-label="Backup file: the theatre sign">
      <h3>{puzzle.sign.title}</h3>
      {puzzle.sign.lines.map(line => <p key={line}>{line}</p>)}
    </article>}
  </section>
}

/** The broken record, folded away on the later steps so the player can read the question again. */
function RecordAgain({ puzzle }: { puzzle: PublicPuzzle<RecordAuthPuzzle> }) {
  const [open, setOpen] = useState(false)
  return <section className="ch-ra-backup">
    <button type="button" className="ch-ra-toggle" data-testid="record-again" aria-expanded={open} onClick={() => setOpen(!open)}>
      {open ? 'Close the Star Compass record' : 'Read the Star Compass record again'}</button>
    {open && <article className="ch-ra-screen" aria-label="Star Compass record">
      <h3>{puzzle.record.title}</h3>
      {puzzle.record.lines.map(line => <p key={line}>{line}</p>)}
    </article>}
  </section>
}

export function RecordAuth({ view, onDraft, onEvent }: Base) {
  const puzzle = view.puzzle as PublicPuzzle<RecordAuthPuzzle>
  const draft = view.draft as Draft
  const stage = view.context.stage

  if (stage === 'claim') return <div className="ch-stack ch-ra ch-ra-claim">
    <article className="ch-ra-screen" aria-label="Star Compass record">
      <h3>{puzzle.record.title}</h3>
      {puzzle.record.lines.map(line => <p key={line}>{line}</p>)}
    </article>
    <label className="field ch-pin-field">Try a year
      <input inputMode="numeric" autoComplete="off" maxLength={4} data-testid="year-input" value={draft.year}
        onChange={e => onDraft({ ...draft, year: digitsOnly(e.target.value, 4) })} /></label>
    <div className="ch-ra-asks" role="group" aria-label="What do you want to do?">
      {puzzle.asks.map(a => <button key={a.id} type="button" data-testid={`ask-${a.id}`}
        className={a.proceeds ? 'ch-ra-ask ch-ra-ask-go' : 'ch-ra-ask'} onClick={() => onEvent(`p.${puzzle.id}.ask:${a.id}`)}>{a.label}</button>)}
    </div>
  </div>

  if (stage === 'visit') return <div className="ch-stack ch-fc ch-ra">
    <article className="ch-fc-visit" aria-label="Question">
      <h3><Avatar speaker="NOVA" /> {puzzle.visit.question}</h3>
      <div className="ch-fc-visit-options" role="group">
        {puzzle.visit.options.map(o => <button key={o.id} type="button" data-testid={`visit-${o.id}`} className="ch-fc-visit-option"
          onClick={() => onDraft({ ...draft, visit: o.id })}>{o.label}</button>)}
      </div>
    </article>
    <button type="button" className="ch-ra-toggle" data-testid="visit-back" onClick={() => onEvent(`p.${puzzle.id}.back`)}>
      ‹ Back to the Star Compass record</button>
  </div>

  if (stage === 'report') return <div className="ch-stack ch-ra ch-hc">
    <RecordAgain puzzle={puzzle} />
    <Sign puzzle={puzzle} draft={draft} onDraft={onDraft} />
    <article className="ch-ra-form" aria-label="Field evidence report">
      <h3>AGENT Z: FIELD EVIDENCE REPORT</h3>
      {puzzle.report.fields.map(f => <label key={f.id} className="field ch-ra-year">{f.label}
        <input inputMode="numeric" autoComplete="off" maxLength={4} data-testid={`report-${f.id}`} value={draft.report[f.id] ?? ''}
          onChange={e => onDraft({ ...draft, report: { ...draft.report, [f.id]: digitsOnly(e.target.value, 4) } })} /></label>)}
      <p className="ch-ra-question">{puzzle.report.question}</p>
      <div className="ch-hc-marks" role="group" aria-label={puzzle.report.question}>
        {puzzle.report.options.map(o => <button key={o.id} type="button" data-testid={`unique-${o.id}`} className="ch-hc-mark"
          aria-pressed={draft.unique === o.id} onClick={() => onDraft({ ...draft, unique: draft.unique === o.id ? null : o.id })}>{o.label}</button>)}
      </div>
    </article>
  </div>

  if (stage === 'restore') return <div className="ch-stack ch-ra">
    <RecordAgain puzzle={puzzle} />
    {puzzle.records.map(r => {
      const need = [...r.pattern].filter(c => c === '?').length
      let k = 0
      const typed = draft.digits[r.id] ?? ''
      return <article key={r.id} className="ch-ra-screen" aria-label={`Record ${r.label}`}>
        <h3>RECORD {r.label}</h3>
        <p>Event: {r.event}</p>
        <p className="ch-ra-digits" aria-label="Year">Year: {[...r.pattern].map((c, i) => {
          const d = c === '?' ? typed[k++] : c
          return <span key={i} className={c === '?' ? 'ch-ra-gap' : undefined}>{d ?? '?'}</span>
        })}</p>
        <label className="field ch-ra-year">Missing digits ({need})
          <input inputMode="numeric" autoComplete="off" maxLength={need} data-testid={`digits-${r.id}`} value={typed}
            onChange={e => onDraft({ ...draft, digits: { ...draft.digits, [r.id]: digitsOnly(e.target.value, need) } })} /></label>
      </article>
    })}
  </div>

  const mark = (key: string) => onDraft({ ...draft, cells: draft.cells.includes(key) ? draft.cells.filter(c => c !== key) : [...draft.cells, key] })
  return <div className="ch-stack ch-ra">
    <RecordAgain puzzle={puzzle} />
    <article className="ch-ra-screen" aria-label="Time decoder">
      <h3>TIME DECODER</h3>
      <ol className="ch-ra-steps">{puzzle.decoder.steps.map(step => <li key={step}>{step}</li>)}</ol>
      {puzzle.decoder.example && <p className="ch-ra-example">{puzzle.decoder.example}</p>}
    </article>
    <p className="ch-ev-help">Tap a square to mark it. Tap again to clear it.</p>
    <table className="ch-ra-matrix" aria-label="Decoding matrix: rows and columns 0 to 9">
      <thead><tr><td aria-hidden="true" />{puzzle.matrix[0].map((_, c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
      <tbody>{puzzle.matrix.map((row, r) => <tr key={r}><th scope="row">{r}</th>
        {row.map((cell, c) => {
          const key = `${r},${c}`
          return <td key={c}><button type="button" data-testid={`cell-${r}-${c}`} aria-pressed={draft.cells.includes(key)}
            aria-label={`Row ${r}, column ${c}: ${cell}`} onClick={() => mark(key)}>{cell}</button></td>
        })}</tr>)}</tbody>
    </table>
    <article className="ch-ra-screen" aria-label="Final authentication">
      <h3>STAR COMPASS: FINAL AUTHENTICATION</h3>
      {puzzle.records.map(r => <p key={r.id}>Record {r.label}: {view.context.years?.[r.id] ?? ''}</p>)}
      <label className="field ch-pin-field">Recovered access key
        <input autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={4} data-testid="key-input" value={draft.key}
          onChange={e => onDraft({ ...draft, key: e.target.value.replace(/[^a-z]/gi, '').slice(0, 4).toUpperCase() })} /></label>
    </article>
  </div>
}
