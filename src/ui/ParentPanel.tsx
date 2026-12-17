import { useState, type ReactNode } from 'react'
import type { Session } from '../engine/session'
import type { ViewModel } from '../contracts/view'

export function ParentPanel({ session, onView, close, jumpTo }: {
  session: Session
  /** The Jump to menu (any chapter's start or end, fresh game, skip time locks) */
  jumpTo?: ReactNode
  onView: (view: ViewModel) => void
  close: () => void
}) {
  const [parent, setParent] = useState(() => session.parentView())
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [exported, setExported] = useState('')
  const [input, setInput] = useState('')
  const [status, setStatus] = useState('')
  const [pending, setPending] = useState(false)
  const [confirmation, setConfirmation] = useState<{ code: string; summary: string }>()
  function apply(view: ViewModel) {
    onView(view)
    setParent(session.parentView())
    setExported('')
    setConfirmation(undefined)
  }
  async function run(work: () => Promise<void>) {
    setPending(true)
    setStatus('')
    try { await work() }
    catch (error) { setStatus(error instanceof Error ? error.message : 'Could not complete the request.') }
    finally { setPending(false) }
  }
  return <main className="ch-shell ch-parent">
    <div className="masthead"><h2>Parent controls</h2><button onClick={close}>Close</button></div>
    <section className="ch-main ch-stack">
      <h3>{parent.chapterTitle}</h3>
      <div className="row">
        <button disabled={pending} onClick={() => {
          if (window.confirm(`Restart ${parent.chapterTitle}?`)) apply(session.restart())
        }}>Restart chapter</button>
        {parent.hasBackup && <button disabled={pending} onClick={() => apply(session.restoreBackup())}>Restore previous progress</button>}
      </div>
      {jumpTo}
      <details><summary>Puzzle progress</summary>
        {parent.puzzles.map(puzzle => <article className="ch-tray" key={puzzle.id}>
          <h4>{puzzle.id} · {puzzle.title}</h4>
          <p>{puzzle.status} · {puzzle.hintsUsed} hints · {puzzle.fails} tries</p>
          <div className="row">
            <button onClick={() => setAnswers({ ...answers, [puzzle.id]: session.revealAnswer(puzzle.id) })}>Show answer</button>
            <button disabled={pending || puzzle.status === 'solved'} onClick={() => {
              if (window.confirm(`Skip ${puzzle.title} and complete its prerequisites?`)) apply(session.dispatch({ type: 'parentSkip', puzzleId: puzzle.id }))
            }}>Skip</button>
            <button disabled={pending} onClick={() => {
              if (window.confirm(`Reset ${puzzle.title} and its dependent puzzles?`)) apply(session.dispatch({ type: 'parentReset', puzzleId: puzzle.id }))
            }}>Reset</button>
          </div>
          {answers[puzzle.id] && <p>{answers[puzzle.id]}</p>}
        </article>)}
      </details>
      <h3>Transfer progress</h3>
      <div className="row">
        <button disabled={pending} onClick={() => void run(async () => setExported(await session.exportCode()))}>Show code</button>
        {exported && <button disabled={pending} onClick={() => void run(async () => {
          await navigator.clipboard.writeText(exported)
          setStatus('Code copied.')
        })}>Copy</button>}
      </div>
      {exported && <label className="field">Progress code<textarea readOnly value={exported} rows={4}
        onFocus={e => e.currentTarget.select()} /></label>}
      <label className="field">Paste a progress code<textarea value={input} rows={4} disabled={pending}
        onChange={e => { setInput(e.target.value); setConfirmation(undefined) }} /></label>
      <button disabled={pending || !input.trim()} onClick={() => void run(async () => {
        const code = input.trim()
        const result = await session.previewCode(code)
        const time = new Date(result.savedAt).toLocaleString()
        setConfirmation({ code, summary: `${result.chapter} · ${result.solved} of ${result.total} done · Saved ${time}` })
      })}>Preview import</button>
      {confirmation && <>
        <p>{confirmation.summary}</p>
        <div className="row"><button className="primary" disabled={pending} onClick={() => void run(async () => {
          apply(await session.importCode(confirmation.code))
          setInput('')
          setStatus('Progress imported.')
        })}>Replace this device’s progress</button>
        <button disabled={pending} onClick={() => setConfirmation(undefined)}>Cancel</button></div>
      </>}
      {status && <p role="status">{status}</p>}
    </section>
  </main>
}
