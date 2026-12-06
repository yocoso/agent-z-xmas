import { useState } from 'react'
import { FieldTools } from './FieldTools'
import { chapter, evidence, referenceAnswer, type Puzzle } from './engine'

export function RevealAnswer({ puzzle, label }: { puzzle: Puzzle; label: string }) {
  const [mode, setMode] = useState<'closed' | 'locked' | 'revealed'>('closed')
  const [error, setError] = useState(false)

  if (mode === 'closed') return (
    <button type="button" aria-label={`Reveal answer for ${label}`} onClick={() => setMode('locked')}>Reveal answer</button>
  )

  if (mode === 'locked') return (
    <form className="parent-reveal" onSubmit={event => {
      event.preventDefault()
      const form = event.currentTarget
      const matches = new FormData(form).get('parent-pin') === '2525'
      form.reset()
      if (matches) {
        setError(false)
        setMode('revealed')
      } else {
        setError(true)
      }
    }}>
      <label className="field">Parent PIN
        <input type="password" name="parent-pin" inputMode="numeric" autoComplete="off" maxLength={4} required autoFocus />
      </label>
      <div className="row">
        <button type="submit">Unlock answer</button>
        <button type="button" onClick={() => { setError(false); setMode('closed') }}>Cancel</button>
      </div>
      {error && <small role="alert">Incorrect PIN. Try again.</small>}
    </form>
  )

  const answer = referenceAnswer(puzzle)
  const cards = [...evidence, ...chapter.puzzles.map(item => ({
    id: item.reward.id, title: item.reward.title ?? item.reward.id, text: item.reward.text,
  }))]

  return <section className="parent-reveal" aria-label={`Answer for ${label}`}>
    {puzzle.type === 'pin-deduction' || puzzle.type === 'polybius' ? <p><strong>{answer}</strong></p> :
      puzzle.type === 'graph-route' ? <p><strong>{puzzle.exampleSolution.map(id => puzzle.nodes.find(node => node.id === id)?.label ?? id).join(' → ')}</strong></p> :
        <FieldTools puzzle={puzzle} draft={answer} cards={cards} />}
    <button type="button" onClick={() => setMode('closed')}>Hide answer</button>
  </section>
}
