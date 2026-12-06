import { FieldTools } from './FieldTools'
import { useState } from 'react'
import { TerminalTools } from './TerminalTools'
import { Listen } from './audio'
import { type Cipher, type Puzzle, type Route, type Save, collectedEvidence, previousScoutPath, reduce, routeRemaining } from './engine'

export function Manual({ puzzle }: { puzzle: Cipher }) {
  return <>
    <table className="manual">
      <caption>Cipher manual</caption>
      <thead><tr><th scope="col">↘</th>{puzzle.grid[0].map((_, i) => <th scope="col" key={i}>{i + 1}</th>)}</tr></thead>
      <tbody>{puzzle.grid.map((row, i) => <tr key={i}><th scope="row">{i + 1}</th>
        {row.map(cell => <td key={cell}>{cell}</td>)}</tr>)}</tbody>
    </table>
    <Listen id="cipher-grid" label="Read the manual aloud" text={puzzle.grid.map((row, i) => `Row ${i + 1}. ${row.join(', ').replace('I/J', 'I or J')}.`).join(' ')} />
  </>
}

function Scout({ puzzle, path, edit }: { puzzle: Route; path: string[]; edit?: (draft: string[]) => void }) {
  const remaining = routeRemaining(puzzle, path)
  const current = path.at(-1)
  const objectives = [puzzle.start, ...puzzle.requiredOrder, puzzle.finish]
  let completed = 1
  for (const id of puzzle.requiredOrder) {
    if (path.indexOf(id) <= path.indexOf(objectives[completed - 1])) break
    completed++
  }
  if (completed === objectives.length - 1 && current === puzzle.finish) completed++
  const [paths, setPaths] = useState(false)
  const nodes = new Map(puzzle.nodes.map(node => [node.id, node]))
  return <>
    <figure className="schematic">
      <svg viewBox="0 0 525 350" role="img" aria-label="Research base map. The path list gives all connections and costs.">
        {puzzle.edges.map(([a, b, energy]) => {
          const from = nodes.get(a)!
          const to = nodes.get(b)!
          const used = path.some((stop, i) => (stop === a && path[i + 1] === b) || (stop === b && path[i + 1] === a))
          const x = (from.x + to.x) / 2
          const y = (from.y + to.y) / 2
          return <g key={a + b} className={used ? 'used' : ''}>
            <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} />
            <circle className="cost" cx={x} cy={y} r="11" />
            <text x={x} y={y} dy=".35em">{energy}</text>
          </g>
        })}
        {puzzle.nodes.map(({ id, label, x, y }) => <g key={id} className={current === id ? 'current' : ''}>
          <circle className="map-node" cx={x} cy={y} r="12" /><text className="map-label" x={x} y={y + 33}>{label}</text>
        </g>)}
      </svg>
      
    </figure>
    <div className="row">
      <Listen id={puzzle.pickups ? "supply-paths" : "scout-paths"} label="Listen to path costs" text={puzzle.edges.map(([a,b,c]) => `${nodes.get(a)?.label} to ${nodes.get(b)?.label} costs ${c}.`).join(' ')} />
      <button type="button" onClick={() => setPaths(!paths)} aria-expanded={paths}>Path list</button>
    </div>
    {paths && <ul>{puzzle.edges.map(([a,b,c]) => <li key={a+b}>{nodes.get(a)?.label} ↔ {nodes.get(b)?.label} · {c} energy</li>)}</ul>}
    <p className="route-status" aria-live="polite">{path.map(id => nodes.get(id)?.label ?? id).join(' → ')} <span>{remaining} energy left</span></p>
    <ol className="objectives" aria-label="Mission objectives">
      {objectives.slice(1).map((id, index) => <li key={id}>
        {nodes.get(id)?.label} · {completed > index + 1 ? 'Visited in order' : 'Pending'}
      </li>)}
      <li>Reserve · {remaining >= puzzle.minimumRemaining ? 'Within budget' : 'Below required energy'}</li>
    </ol>
    {edit && <div className="row" role="group" aria-label="Add a stop">
      {puzzle.nodes.map(({ id, label }) => <button type="button" key={id} aria-label={`Move to ${label}`}
        disabled={routeRemaining(puzzle, [...path, id]) < 0} onClick={() => edit([...path, id])}>{label}{Boolean(puzzle.pickups?.[id]) && path.includes(id) && <small>Pack used</small>}</button>)}
      <button type="button" disabled={path.length === 1} onClick={() => edit(path.slice(0, -1))}>Undo</button>
      <button type="button" disabled={path.length === 1} onClick={() => edit([puzzle.start])}>Clear route</button>
    </div>}
  </>
}

export function PuzzleView({ puzzle, save, dispatch }: {
  puzzle: Puzzle; save: Save; dispatch: (action: Parameters<typeof reduce>[1]) => void
}) {
  const [slot, setSlot] = useState(0)
  const note = save.notes[puzzle.id] ?? {}
  const edit = (draft: string | string[]) => dispatch({ type: 'draft', id: puzzle.id, draft })
  if (note.status) return <section className="discovery achievement">
    <span className="achievement-mark" aria-hidden="true">✓</span>
    <h2>{puzzle.reward.title ?? 'Investigation complete'}</h2>
    <p className="eyebrow">{note.status === 'skipped' ? 'Opened by parent' : 'Evidence recovered'}</p>
    <p>{puzzle.reward.text} <Listen id={puzzle.reward.id} text={puzzle.reward.text} label="Play discovery" /></p>
    <details className="workbench">
      <summary>Review puzzle and result</summary>
      {!(puzzle.type === 'graph-route' && previousScoutPath(note.draft)) && <p>{puzzle.prompt}</p>}
      {puzzle.type === 'pin-deduction' && <>
        <p>{puzzle.attempts.map(({guess, exact, misplaced}) => `${guess} (${exact} right, ${misplaced} misplaced)`).join(' · ')}</p>
        {note.draft && <p>Submitted PIN: <strong>{note.draft}</strong></p>}
      </>}
      {puzzle.type === 'graph-route' && (previousScoutPath(note.draft)
        ? <p>Route from the previous map: Entrance → Communications → Control → Exit.</p>
        : <Scout puzzle={puzzle} path={Array.isArray(note.draft) ? note.draft : [puzzle.start]} />)}
      {puzzle.type === 'polybius' && <>
        <p className="signal">{puzzle.message.map((pair, i) => <span key={i}>{pair}</span>)}</p>
        {note.draft && <p>Decoded transmission: <strong>{note.draft}</strong></p>}
      </>}
      {(puzzle.type === 'choice' || puzzle.type === 'circuit' || puzzle.type === 'logic-grid' || puzzle.type === 'evidence-match') && <FieldTools puzzle={puzzle} draft={note.draft} cards={collectedEvidence(save)} />}
    </details>
  </section>
  return <section className="mechanism">
    <p>{puzzle.prompt} <Listen id={puzzle.id} text={puzzle.prompt} /></p>
    <form onSubmit={event => { event.preventDefault(); dispatch({ type: 'submit', id: puzzle.id }) }}>
      {puzzle.type === 'pin-deduction' && <>
        <table className="attempts">
          <caption>Terminal attempt log</caption>
          <thead><tr><th scope="col">Attempt</th><th scope="col">Right position</th><th scope="col">Wrong position</th></tr></thead>
          <tbody>{puzzle.attempts.map(({ guess, exact, misplaced }) => <tr key={guess}>
            <th scope="row">{guess}</th><td>{exact}</td><td>{misplaced}</td></tr>)}</tbody>
        </table>
        <Listen id="pin-record" label="Listen to attempt log" text={puzzle.attempts.map(({guess, exact, misplaced}) =>
          `${[...guess].join(', ')}. ${exact} in the right position. ${misplaced} in the wrong position.`).join(' ')} />
        <TerminalTools draft={String(note.draft ?? '')} marks={note.marks ?? []} edit={edit}
          mark={mark => dispatch({ type: 'mark', id: puzzle.id, mark })} />
      </>}
      {puzzle.type === 'graph-route' && <Scout puzzle={puzzle}
        path={Array.isArray(note.draft) ? note.draft : [puzzle.start]} edit={edit} />}
      {puzzle.type === 'polybius' && <>
        <div className="signal" role="group" aria-label="Recorded number pairs">
          {puzzle.message.map((pair, i) => <button key={i} type="button" aria-pressed={slot === i}
            aria-label={`Pair ${i + 1}, ${pair}`} onClick={event => {
              setSlot(i)
              const field = event.currentTarget.form?.querySelector('input')
              field?.focus()
              field?.setSelectionRange(i, i + 1)
            }}>
            {pair}<small>{String(note.draft ?? '')[i] || '·'}</small>
          </button>)}
        </div>
        <Listen id="radio-signal" label="Listen to the number pairs"
          text={puzzle.message.map(pair => [...String(pair)].join(', ')).join('. ')} />
        <p className="fiction-note">Your recovered clues are in the journal.</p>
        <label className="field">Decoded transmission<input autoCapitalize="characters" autoComplete="off" spellCheck={false}
          maxLength={32} value={String(note.draft ?? '')} onChange={event => edit(event.target.value.replace(/[^a-z ]/gi, ''))} /></label>
      </>}
      {(puzzle.type === 'choice' || puzzle.type === 'circuit' || puzzle.type === 'logic-grid' || puzzle.type === 'evidence-match') && <FieldTools puzzle={puzzle} draft={note.draft} edit={edit} cards={collectedEvidence(save)} />}
      <div className="row actions">
        <button className="primary" type="submit">{puzzle.type === 'graph-route' ? 'Send scout' :
          puzzle.type === 'pin-deduction' ? 'Unlock terminal' :
          puzzle.type === 'circuit' ? 'Test circuit' : puzzle.type === 'logic-grid' ? 'Check signal file' :
          puzzle.type === 'choice' ? 'Send reply' : puzzle.type === 'evidence-match' ? 'Submit case file' : 'Send to Headquarters'}</button>
        {(note.hints ?? 0) < puzzle.hints.length && <button type="button" onClick={() => dispatch({ type: 'hint', id: puzzle.id })}>
          {(note.hints ?? 0) ? 'Next hint' : 'Get a hint'}</button>}
      </div>
      {note.feedback && <p role="status" className="feedback">{note.feedback}</p>}
    </form>
    {puzzle.hints.slice(0, note.hints ?? 0).map((hint, i) => <aside key={hint} className="hint">
      <p><strong>Hint {i + 1}</strong> · {hint} <Listen id={`${puzzle.id}-hint-${i + 1}`} text={hint} /></p>
    </aside>)}
  </section>
}
