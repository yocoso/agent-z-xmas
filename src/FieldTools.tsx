import { useState } from 'react'
import { Listen } from './audio'
import type { CaseBoard, Choice, Circuit, Logic } from './engine'
import { circuitStatus, directions } from './field-mechanics'

type FieldPuzzle = Choice | Circuit | Logic | CaseBoard
type Card = { id: string; title: string; text: string }

export function FieldTools({ puzzle, draft, edit, cards }: {
  puzzle: FieldPuzzle
  draft?: string | string[]
  edit?: (value: string | string[]) => void
  cards: Card[]
}) {
  const [questionIndex, setQuestionIndex] = useState(0)
  const selections = Array.isArray(draft) ? draft : []
  const locked = !edit
  function setAt(values: string[], index: number, value: string) {
    edit?.(values.map((item, i) => i === index ? value : item))
  }

  if (puzzle.type === 'choice') return <fieldset className="case-choices">
    <legend>Reply to Headquarters</legend>
    {puzzle.options.map(option => <label key={option.id} className="case-option">
      <input type="radio" name={puzzle.id} checked={draft === option.id} disabled={locked} onChange={() => edit?.(option.id)} />
      {option.text}
    </label>)}
  </fieldset>

  if (puzzle.type === 'circuit') {
    const starts = puzzle.tiles.map(tile => String(tile.start))
    const values = selections.length ? selections : starts
    const status = circuitStatus(puzzle, values)
    const labels = ['up', 'right', 'down', 'left']
    return <>
      <div className="circuit-board" style={{ gridTemplateColumns: `repeat(${puzzle.width}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${puzzle.height}, 1fr)` }}>
        {puzzle.tiles.map((tile, i) => {
          const arms = directions.flatMap(({ bit }, index) => status.masks[i] & bit ? [labels[index]] : [])
          const ports = puzzle.ports.filter(port => port.x === tile.x && port.y === tile.y)
          return <button key={i} className={`wire-tile ${status.lit.has(i) ? 'powered' : ''}`}
            style={{ gridColumn: tile.x + 1, gridRow: tile.y + 1 }} type="button" disabled={locked}
            aria-label={`Row ${tile.y + 1}, column ${tile.x + 1}. Wires ${arms.join(', ')}. ${ports.map(port => port.label).join(', ')}`}
            onClick={() => setAt(values, i, String((Number(values[i]) + 1) % 4))}>
            <span className="wire-hub" aria-hidden="true" />
            {arms.map(arm => <span className={`wire-arm wire-${arm}`} key={arm} aria-hidden="true" />)}
          </button>
        })}
      </div>
      <p className="eyebrow">Power enters at row 2, left edge. Outputs are on the right edge.</p>
      <ul className="output-list" aria-live="polite">{puzzle.ports.filter(port => !port.source).map(port =>
        <li key={port.label}>{port.label} · {status.ports[puzzle.ports.indexOf(port)] ? 'Online' : 'Offline'}</li>)}</ul>
      {edit && <button type="button" onClick={() => edit(starts)}>Reset wires</button>}
    </>
  }

  if (puzzle.type === 'logic-grid') {
    const values = puzzle.entities.flatMap((_, row) => puzzle.categories.map((_, col) => selections[row * puzzle.categories.length + col] ?? ''))
    return <>
      <ol className="field-clues">{puzzle.clues.map(clue => <li key={clue.text}>{clue.text}</li>)}</ol>
      <Listen id="signal-clues" label="Play the clues" text={puzzle.clues.map(clue => clue.text).join(' ')} />
      <table className="manual signal-board">
        <caption>Signal file</caption>
        <thead><tr><th scope="col">Signal</th>{puzzle.categories.map(category => <th key={category.id} scope="col">{category.label}</th>)}</tr></thead>
        <tbody>{puzzle.entities.map((entity, row) => <tr key={entity}><th scope="row">{entity}</th>
          {puzzle.categories.map((category, col) => {
            const index = row * puzzle.categories.length + col
            return <td key={category.id}><select aria-label={`${entity} ${category.label}`} value={values[index]}
              disabled={locked} onChange={event => setAt(values, index, event.target.value)}>
              <option value="">Choose</option>{category.values.map(value => <option key={value} value={value}>{value}</option>)}
            </select></td>
          })}
        </tr>)}</tbody>
      </table>
    </>
  }

  const values = puzzle.questions.map((_, i) => selections[i] ?? '')
  if (locked) return <div className="case-board">{puzzle.questions.map((question, i) => {
    const pinned = cards.find(card => card.id === values[i])
    return <section key={question.id} className="case-pin">
      <h3>{question.text}</h3>
      {pinned && <p><strong>{pinned.title}</strong><br />{pinned.text} <Listen id={pinned.id} text={pinned.text} /></p>}
    </section>
  })}</div>

  const question = puzzle.questions[questionIndex]
  const options = question.options.flatMap(id => cards.filter(card => card.id === id))
  return <section className="case-pin case-question">
    <nav className="row" aria-label="Case board questions">
      {puzzle.questions.map((item, index) => <button key={item.id} type="button"
        aria-label={`Question ${index + 1}${values[index] ? ', card pinned' : ''}`}
        aria-pressed={questionIndex === index} onClick={() => setQuestionIndex(index)}>
        {index + 1}{values[index] && <span aria-hidden="true"> ✓</span>}
      </button>)}
    </nav>
    <h3>{question.text}</h3>
    <div className="evidence-options" role="group" aria-label="Evidence cards">
      {options.map(card => <article key={card.id}>
        <button type="button" aria-pressed={values[questionIndex] === card.id}
          aria-label={`Pin ${card.title}`} onClick={() => setAt(values, questionIndex, card.id)}>
          <strong>{card.title}</strong><span>{card.text}</span>
        </button>
        <Listen id={card.id} text={card.text} label={`Listen to ${card.title}`} />
      </article>)}
    </div>
    {questionIndex < puzzle.questions.length - 1 && <button type="button"
      onClick={() => setQuestionIndex(questionIndex + 1)}>Next question →</button>}
  </section>
}
