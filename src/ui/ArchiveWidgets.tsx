/**
 * Chapter 2 puzzle widgets: code entry (2.1), text compare (2.2) and the rule table with the Compass (2.3).
 * They draw what the engine says and send drafts and events back; no answer checking here.
 */
import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import type { CodeEntryPuzzle, RuleTablePuzzle, TextComparePuzzle } from '../contracts/chapter'
import type { Drafts, PublicPuzzle, PuzzleWidgetProps } from '../contracts/view'

type Base = Omit<PuzzleWidgetProps, 'view'> & { view: PuzzleWidgetProps['view'] }
const digits = '1234567890'.split('')

/** Pointer drag (works with a finger): drag a token and drop it on any element marked with data-drop. */
export function useDrop<T>(onDrop: (token: T, target: string) => void) {
  const [ghost, setGhost] = useState<{ label: string; x: number; y: number; over?: string }>()
  const press = useRef<{ token: T; label: string; x: number; y: number; moved: boolean }>()
  const dragged = useRef(false)
  const targetAt = (x: number, y: number) => document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-drop]')?.dataset.drop
  const handlers = (token: T, label: string) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => { press.current = { token, label, x: e.clientX, y: e.clientY, moved: false }; e.currentTarget.setPointerCapture(e.pointerId) },
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      const p = press.current
      if (!p) return
      if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 8) return
      p.moved = true
      setGhost({ label: p.label, x: e.clientX, y: e.clientY, over: targetAt(e.clientX, e.clientY) })
    },
    onPointerUp: (e: ReactPointerEvent<HTMLElement>) => {
      const p = press.current
      press.current = undefined
      if (!p?.moved) return
      dragged.current = true
      setGhost(undefined)
      const target = targetAt(e.clientX, e.clientY)
      if (target !== undefined) onDrop(p.token, target)
    },
    onPointerCancel: () => { press.current = undefined; setGhost(undefined) },
  })
  /** True once after a drag ended, so the click that follows a drag is ignored. */
  const consumeDrag = () => { const d = dragged.current; dragged.current = false; return d }
  const layer = ghost && <div className="ch-ev-ghost" aria-hidden="true" style={{ left: ghost.x, top: ghost.y }}>{ghost.label}</div>
  return { handlers, consumeDrag, layer, over: ghost?.over, ghost }
}

// ---------- 2.1 code entry ----------

export function CodeEntry({ view, onDraft }: Base) {
  const puzzle = view.puzzle as PublicPuzzle<CodeEntryPuzzle>
  const code = view.draft as Drafts['code-entry']
  const wrong = view.context.rejected
  return <div className="ch-stack ch-terminal">
    <div className={wrong ? 'ch-terminal-screen ch-terminal-wrong' : 'ch-terminal-screen'}>
      <span className="ch-terminal-prefix">{puzzle.prefix}</span>
      <output className="ch-terminal-code" aria-live="polite" aria-invalid={wrong || undefined} data-testid="code-display">
        {code || '_'.repeat(puzzle.digits)}
      </output>
    </div>
    {wrong && <p className="ch-terminal-note" role="status">No archive under that flight number.</p>}
    <div className="ch-key-grid ch-archive-keypad keypad" role="group" aria-label="Number keypad">
      {digits.map(d => <button key={d} data-testid={`code-key-${d}`} disabled={code.length >= puzzle.digits}
        aria-label={`Enter ${d}`} onClick={() => onDraft(code + d)}>{d}</button>)}
    </div>
    <button disabled={!code} onClick={() => onDraft(code.slice(0, -1))}>Delete digit</button>
  </div>
}

// ---------- 2.2 text compare ----------

export function TextCompare({ view, onDraft }: Base) {
  const puzzle = view.puzzle as PublicPuzzle<TextComparePuzzle>
  const draft = view.draft as Drafts['text-compare']
  const stage = view.context.stage
  const [slot, setSlot] = useState<string>()
  const cells = (view.context.changed ?? []).flatMap(i => [`${i}:before`, `${i}:after`])
  function put(label: string, cell = slot ?? cells.find(c => !valueOf(c))) {
    if (!cell) return
    const [i, side] = cell.split(':')
    const row = { ...(draft.table[i] ?? { before: null, after: null }), [side]: label }
    onDraft({ ...draft, table: { ...draft.table, [i]: row } })
    const nextEmpty = cells.find(c => c !== cell && !valueOf(c))
    setSlot(nextEmpty)
  }
  const valueOf = (cell: string) => { const [i, side] = cell.split(':'); return draft.table[i]?.[side as 'before' | 'after'] ?? null }
  const clear = (cell: string) => { const [i, side] = cell.split(':'); onDraft({ ...draft, table: { ...draft.table, [i]: { ...(draft.table[i] ?? { before: null, after: null }), [side]: null } } }) }
  const drop = useDrop<string>((label, cell) => put(label, cell))

  if (stage === 'guess') return <div className="ch-stack ch-guess">
    <h3>{puzzle.guess.prompt}</h3>
    <div className="ch-guess-options" role="group" aria-label={puzzle.guess.prompt}>
      {puzzle.guess.options.map(o => <button key={o.id} data-testid={`guess-${o.id}`} aria-pressed={draft.guess === o.id}
        onClick={() => onDraft({ ...draft, guess: o.id })}>{o.label}</button>)}
    </div>
  </div>

  if (stage === 'decide') return <div className="ch-stack ch-decide">
    <p className="ch-ev-help">{puzzle.question
      ? <>For each change, answer before and after: <strong>{puzzle.question}</strong> Drag a tag into a box, or tap a box and then a tag.</>
      : 'For each change: who decided before, and who decides after? Drag a tag into a box, or tap a box and then a tag.'}</p>
    <table className="ch-decide-table">
      <thead><tr><th>Changed sentence</th><th>Before</th><th>After</th></tr></thead>
      <tbody>{(view.context.changed ?? []).map(i => <tr key={i}>
        <td><span className="ch-decide-old">{puzzle.original[i]}</span><span className="ch-decide-new">{puzzle.current[i]}</span></td>
        {(['before', 'after'] as const).map(side => {
          const cell = `${i}:${side}`
          const v = valueOf(cell)
          return <td key={side}><div className={`ch-decide-cell${v ? ' ch-decide-filled' : ''}${slot === cell || drop.over === cell ? ' ch-decide-on' : ''}`} data-drop={cell}>
            <button data-testid={`cell-${i}-${side}`} aria-pressed={slot === cell} aria-label={`${side}: ${v ?? 'empty'}`}
              onClick={() => setSlot(slot === cell ? undefined : cell)}>{v ?? '?'}</button>
            {v && <button className="ch-decide-clear" aria-label={`Clear ${side}`} onClick={() => clear(cell)}>✕</button>}
          </div></td>
        })}
      </tr>)}</tbody>
    </table>
    <div className="ch-decide-tags" role="group" aria-label="Tags">
      {puzzle.labels.map(l => <button key={l} data-testid={`tag-${l}`} className="ch-decide-tag" {...drop.handlers(l, l)}
        onClick={() => { if (!drop.consumeDrag()) put(l) }}>{l}</button>)}
    </div>
    {drop.layer}
  </div>

  // find: tap the changed sentences in the current version
  const toggle = (i: number) => onDraft({ ...draft, selected: draft.selected.includes(i) ? draft.selected.filter(x => x !== i) : [...draft.selected, i] })
  return <div className="ch-docs">
    <article className="ch-doc"><h3>Original version <small>2018</small></h3>
      {puzzle.bylines?.original && <p className="ch-doc-byline">{puzzle.bylines.original}</p>}
      <p>{puzzle.original.map((sentence, i) => <span key={i}>{sentence} </span>)}</p></article>
    <article className="ch-doc ch-doc-current"><h3>Current version <small>2026</small></h3>
      {puzzle.bylines?.current && <p className="ch-doc-byline">{puzzle.bylines.current}</p>}
      <p className="ch-ev-help">Tap every sentence that was changed.</p>
      <p>{puzzle.current.map((sentence, i) => <button key={i} type="button" data-testid={`sentence-${i}`}
        className={draft.selected.includes(i) ? 'ch-sentence ch-sentence-on' : 'ch-sentence'} aria-pressed={draft.selected.includes(i)}
        onClick={() => toggle(i)}>{sentence}</button>)}</p></article>
  </div>
}

// ---------- 2.3 rule table and the Compass ----------

export function RuleTable({ view, onDraft, onEvent, onSubmit }: Base) {
  const puzzle = view.puzzle as PublicPuzzle<RuleTablePuzzle>
  const draft = view.draft as Drafts['rule-table']
  const table = view.context.ruleTable!
  const stage = view.context.stage
  const unit = puzzle.rowLabel ?? 'Row'
  const units = unit.toLowerCase() + 's'

  const order = ['rule', 'fill', 'check', 'tune']

  if (stage === 'tune') return <CompassRing onLock={() => onEvent(`p.${puzzle.id}.lock`)} />

  return <div className="ch-stack ch-rule">
    {puzzle.guide && <section className="ch-rule-guide" aria-label={puzzle.guide.title}>
      <h3>{puzzle.guide.title}</h3>
      {/* Steps with `from` stay hidden until that stage (the person check appears after NOVA fills the table) */}
      <ol>{puzzle.guide.steps.filter(x => !x.from || order.indexOf(stage ?? '') >= order.indexOf(x.from)).map(x =>
        <li key={x.text} className={stage && x.stages.includes(stage) ? 'ch-rule-guide-now' : undefined}>{x.text}</li>)}</ol>
    </section>}
    {stage === 'fill' && <button className="primary ch-rule-fill" data-testid="ask-nova" onClick={() => onEvent(`p.${puzzle.id}.fill`)}>Ask NOVA to fill the rest</button>}
    <div className="ch-rule-scroll">
      <table className="ch-rule-table">
        <thead><tr><th>{unit}</th><th>{puzzle.readingsLabel ?? 'Readings'}</th><th>Result</th></tr></thead>
        <tbody>{table.rows.map((row, i) => {
          const given = i < puzzle.given
          const checking = row.check !== undefined
          return <tr key={i} className={given ? 'ch-rule-given' : checking ? 'ch-rule-checkrow' : undefined}>
            <th>{i + 1}</th>
            <td>{row.values.join(' · ')}</td>
            <td>{checking
              ? <input aria-label={`${unit} ${i + 1} result`} data-testid={`check-${i}`} inputMode="numeric" maxLength={4}
                  aria-invalid={row.check === 'wrong' || undefined}
                  className={row.check === 'ok' ? 'ch-check-ok' : row.check === 'wrong' ? 'ch-check-wrong' : undefined}
                  value={draft.checks[i] ?? ''} onChange={e => onDraft({ ...draft, checks: { ...draft.checks, [i]: e.target.value.replace(/\D/g, '') } })} />
              : <strong>{row.result ?? '—'}</strong>}</td>
          </tr>
        })}</tbody>
      </table>
    </div>
    {stage === 'rule' && <>
      <p className="ch-ev-help">Which rule turns each {unit.toLowerCase()}'s three readings into Dr. Orion's number? Pick one, then press Use this rule.</p>
      <div className="ch-rule-cards" role="group" aria-label="Rule cards">
        {puzzle.rules.map(r => <button key={r.id} data-testid={`rule-${r.id}`} className="ch-rule-card" aria-pressed={draft.rule === r.id}
          onClick={() => onDraft({ ...draft, rule: r.id })}>{r.label}</button>)}
      </div>
    </>}
    {stage === 'check' && <HoldToSign enabled={view.submit.enabled} onSign={onSubmit}
      waiting={`Check ${units} ${puzzle.checkRows.map(r => r + 1).join(' and ')} to sign`} />}
  </div>
}

/** Hold the button for two seconds to sign (2.3). Lights up only when the checked rows agree. */
function HoldToSign({ enabled, onSign, waiting }: { enabled: boolean; onSign: () => void; waiting: string }) {
  const [held, setHeld] = useState(0)
  const [early, setEarly] = useState(false)
  const timer = useRef<number>()
  const done = useRef(false)
  const start = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!enabled) return
    e.preventDefault()
    // Keep receiving this finger's events even if it slides a little off the button
    e.currentTarget.setPointerCapture?.(e.pointerId)
    done.current = false
    setEarly(false)
    const t0 = performance.now()
    const tick = () => {
      const p = Math.min(1, (performance.now() - t0) / 2000)
      setHeld(p)
      if (p >= 1) { done.current = true; setHeld(0); onSign(); return }
      timer.current = requestAnimationFrame(tick)
    }
    timer.current = requestAnimationFrame(tick)
  }
  const stop = () => {
    if (timer.current) cancelAnimationFrame(timer.current)
    timer.current = undefined
    // Let go too soon: say so instead of doing nothing
    if (!done.current && held > 0) setEarly(true)
    setHeld(0)
  }
  return <button className="ch-hold" data-testid="hold-sign" disabled={!enabled} style={{ ['--held' as string]: `${held * 360}deg` }}
    onPointerDown={start} onPointerUp={stop} onPointerCancel={stop} onContextMenu={e => e.preventDefault()}
    onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && enabled) { e.preventDefault(); onSign() } }}>
    <span>{!enabled ? waiting : held > 0 ? 'Keep holding…' : early ? 'Hold it down for 2 seconds' : 'Hold to sign'}</span>
  </button>
}

/** Turn the Compass's outer ring until the signal is strongest; then it locks (2.3). No wrong answer here. */
function CompassRing({ onLock }: { onLock: () => void }) {
  const [angle, setAngle] = useState(0)
  const [locked, setLocked] = useState(false)
  const center = useRef<{ x: number; y: number }>()
  const TARGET = 70
  const off = Math.abs(((angle - TARGET + 540) % 360) - 180)
  const strength = Math.max(0, 1 - off / 180)
  function turn(next: number) {
    if (locked) return
    const a = (next + 360) % 360
    setAngle(a)
    if (Math.abs(((a - TARGET + 540) % 360) - 180) <= 15) { setLocked(true); onLock() }
  }
  const pointer = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!center.current) return
    turn(Math.atan2(e.clientY - center.current.y, e.clientX - center.current.x) * 180 / Math.PI + 90)
  }
  return <div className="ch-stack ch-compass">
    <p className="ch-ev-help">Turn the outer ring until the signal is strongest.</p>
    <div className="ch-compass-dial" data-testid="compass-ring" role="slider" tabIndex={0} aria-label="Compass ring"
      aria-valuemin={0} aria-valuemax={359} aria-valuenow={Math.round(angle)} aria-valuetext={locked ? 'Signal locked' : `Signal ${Math.round(strength * 100)} percent`}
      onPointerDown={e => { const r = e.currentTarget.getBoundingClientRect(); center.current = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; e.currentTarget.setPointerCapture(e.pointerId); pointer(e) }}
      onPointerMove={e => e.buttons && pointer(e)}
      onKeyDown={e => { if (e.key === 'ArrowRight' || e.key === 'ArrowUp') turn(angle + 10); if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') turn(angle - 10) }}>
      <div className="ch-compass-bezel" style={{ transform: `rotate(${angle}deg)` }}><span /></div>
      <div className="ch-compass-face">{locked ? '➤' : '•'}</div>
    </div>
    <div className="ch-compass-meter" aria-hidden="true"><span style={{ width: `${Math.round(strength * 100)}%` }} /></div>
    <p className="ch-compass-read" role="status">{locked ? 'Signal locked' : `Signal ${Math.round(strength * 100)}%`}</p>
    <div className="row"><button onClick={() => turn(angle - 10)} aria-label="Turn left">⟲ Turn left</button>
      <button onClick={() => turn(angle + 10)} aria-label="Turn right">Turn right ⟳</button></div>
  </div>
}
