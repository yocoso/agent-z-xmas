/**
 * Chapter 4 puzzle widgets: repairing the Star Compass (4.1: choose a plan, test the parts, mark the broken memory
 * blocks) and testing it (4.2: self-tests, then matching each signal to a port and a colour). They draw what the
 * engine says (test results, clue marks) and send drafts back; no answer checking here.
 */
import { useState } from 'react'
import type { CompassRepairPuzzle, SignalMatchPuzzle } from '../contracts/chapter'
import type { Drafts, PublicPuzzle, PuzzleWidgetProps } from '../contracts/view'
import { useDrop } from './ArchiveWidgets'
import { Avatar } from './Avatar'

type Base = Omit<PuzzleWidgetProps, 'view'> & { view: PuzzleWidgetProps['view'] }

// ---------- 4.1 repair ----------

export function RepairBench({ view, onDraft }: Base) {
  const puzzle = view.puzzle as PublicPuzzle<CompassRepairPuzzle>
  const draft = view.draft as Drafts['compass-repair']
  const { stage, rejected } = view.context
  const repair = view.context.repair!

  const screen = <p className="ch-repair-screen" role="status">
    {puzzle.screen.split(' · ').map(part => <span key={part} className={/NONE|: 0/.test(part) ? 'ch-repair-bad' : undefined}>{part}</span>)}
  </p>

  if (stage === 'plan') return <div className="ch-stack ch-repair">
    {screen}
    <p className="ch-ev-help">Two ways to fix it. Pick one, then press Choose.</p>
    <div className="ch-plans" role="group" aria-label="Repair plans">
      {puzzle.plans.map(p => <button key={p.id} type="button" data-testid={`plan-${p.id}`} aria-pressed={draft.plan === p.id}
        className={`ch-plan ch-plan-${p.by.toLowerCase()}`} onClick={() => onDraft({ ...draft, plan: p.id })}>
        <span className="ch-plan-head"><Avatar speaker={p.by} /><strong>{p.title}</strong></span>
        <span>{p.text}</span>
      </button>)}
    </div>
  </div>

  if (stage === 'diagnose') return <div className="ch-stack ch-repair">
    {screen}
    <p className="ch-ev-help">The signal goes through the parts from left to right. Test each part, then tap the first one that fails and press This one.</p>
    <ol className="ch-chain" aria-label="Compass parts">
      {puzzle.parts.map((part, i) => {
        const r = repair.results[part.id]
        const picked = draft.pick === part.id
        return <li key={part.id} className={`ch-part${r ? (r.ok ? ' ch-part-ok' : ' ch-part-fail') : ''}${picked ? ' ch-part-picked' : ''}${rejected && picked ? ' ch-part-wrong' : ''}`}>
          <span className="ch-chain-node" aria-hidden="true">{i + 1}</span>
          <button type="button" className="ch-part-pick" data-testid={`part-${part.id}`} aria-pressed={picked}
            onClick={() => onDraft({ ...draft, pick: part.id })}>
            <strong>{part.label}</strong>
            <span className="ch-part-result">{r
              ? <><b>{r.ok ? 'OK' : 'FAIL'}</b>{' '}{r.detail}</>
              : 'Not tested'}</span>
          </button>
          <button type="button" className="ch-part-test" data-testid={`test-${part.id}`} disabled={Boolean(r)}
            onClick={() => onDraft({ ...draft, tested: [...draft.tested, part.id] })}>{r ? 'Tested' : 'Test'}</button>
        </li>
      })}
    </ol>
  </div>

  // restore and ready: the eight memory blocks
  const ready = stage === 'ready'
  const toggle = (i: number) => onDraft({ ...draft, flagged: draft.flagged.includes(i) ? draft.flagged.filter(x => x !== i) : [...draft.flagged, i] })
  return <div className="ch-stack ch-repair">
    <p className="ch-ev-help">{ready
      ? 'All three broken blocks found. Press Restore from backup.'
      : 'In a good block, the three numbers add up to the check number. Tap every block that does not add up, then press Check.'}</p>
    <ol className="ch-blocks" aria-label="Memory blocks">
      {puzzle.blocks.map((b, i) => {
        const on = draft.flagged.includes(i)
        return <li key={i}><button type="button" data-testid={`block-${i + 1}`} aria-pressed={on} disabled={ready}
          className={`ch-block${ready && on ? ' ch-block-broken' : ''}${rejected && on ? ' ch-block-wrong' : ''}`}
          onClick={() => toggle(i)}>
          <span className="ch-block-n">Block {i + 1}{ready && on && <b>Broken</b>}</span>
          <span className="ch-block-sum">{b[0]} + {b[1]} + {b[2]}</span>
          <span className="ch-block-check">check <strong>{b[3]}</strong></span>
        </button></li>
      })}
    </ol>
  </div>
}

// ---------- 4.2 test and decode ----------

export function SignalMatch({ view, onDraft }: Base) {
  const puzzle = view.puzzle as PublicPuzzle<SignalMatchPuzzle>
  const draft = view.draft as Drafts['signal-match']
  const { stage, ran = {}, clueMarks } = view.context

  if (stage === 'selftest') return <div className="ch-stack ch-selftest">
    <p className="ch-ev-help">Run each test on the repaired Compass.</p>
    <ul className="ch-tests">{puzzle.tests.map(t => <li key={t.id} className={ran[t.id] ? 'ch-test-pass' : undefined}>
      <strong>{t.label}</strong>
      {ran[t.id] ? <span className="ch-test-result">✓ {ran[t.id]}</span>
        : <button type="button" data-testid={`run-${t.id}`} onClick={() => onDraft({ ...draft, ran: [...draft.ran, t.id] })}>Run</button>}
    </li>)}</ul>
  </div>

  type Kind = 'port' | 'color'
  // A token is "port:cabo" or "color:red"; a slot is "EARTH|port"
  const [held, setHeld] = useState<string | null>(null)
  const place = (token: string, slot: string) => {
    const [kind, id] = token.split(':') as [Kind, string]
    const [sig, slotKind] = slot.split('|') as [string, Kind]
    if (kind !== slotKind) return
    // Each token is used once: take it off any other signal first
    const next = { ...draft[kind] }
    for (const k of Object.keys(next)) if (next[k] === id) next[k] = null
    next[sig] = id
    onDraft({ ...draft, [kind]: next })
    setHeld(null)
  }
  const drop = useDrop<string>(place)
  const clear = (sig: string, kind: Kind) => onDraft({ ...draft, [kind]: { ...draft[kind], [sig]: null } })
  const tapSlot = (sig: string, kind: Kind) => {
    if (held?.startsWith(`${kind}:`)) return place(held, `${sig}|${kind}`)
    if (draft[kind][sig]) clear(sig, kind)
  }
  const used = (kind: Kind) => new Set(Object.values(draft[kind]).filter(Boolean))
  const label = (kind: Kind, id: string) => (kind === 'port' ? puzzle.ports : puzzle.colors).find(x => x.id === id)?.label ?? id
  const token = (kind: Kind, id: string) => <button key={id} type="button" data-testid={`chip-${kind}-${id}`}
    className={`ch-token ch-token-${kind}${kind === 'color' ? ` ch-token-${id}` : ''}${held === `${kind}:${id}` ? ' ch-token-held' : ''}`}
    aria-pressed={held === `${kind}:${id}`} {...drop.handlers(`${kind}:${id}`, label(kind, id))}
    onClick={() => { if (!drop.consumeDrag()) setHeld(held === `${kind}:${id}` ? null : `${kind}:${id}`) }}>{label(kind, id)}</button>

  return <div className="ch-stack ch-match">
    <article className="ch-route-card" aria-label="Route">
      <h3>Route</h3>
      <ol>{puzzle.ports.map((p, i) => <li key={p.id}><span className="ch-route-n">Stop {i + 1}</span><strong>{p.label}</strong><small>{p.date}</small></li>)}</ol>
    </article>
    <ol className="ch-clues" aria-label="Clues">
      {puzzle.clues.map((c, i) => {
        const mark = clueMarks?.[i]
        return <li key={c.text} className={mark === undefined ? undefined : mark ? 'ch-clue-ok' : 'ch-clue-no'}>
          <span className="ch-clue-n">Clue {i + 1}</span>{c.text}
          {mark !== undefined && <strong className="ch-clue-mark" aria-label={mark ? 'fits' : 'does not fit'}>{mark ? '✓' : '✗'}</strong>}
        </li>
      })}
    </ol>

    <p className="ch-ev-help">Drag a colour and a port into each signal's slots (or tap a card, then a slot). Tap a filled slot to empty it.</p>
    <div className="ch-crystals">
      {puzzle.signals.map(sig => {
        const color = draft.color[sig], port = draft.port[sig]
        return <section key={sig} className={`ch-crystal${color ? ` ch-crystal-${color}` : ''}`} aria-label={sig}>
          <svg className="ch-signal-icon" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="30" r="4" fill="currentColor" />
            <path d="M16 22a11 11 0 0 1 16 0M10 16a19 19 0 0 1 28 0M4 10a27 27 0 0 1 40 0" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" /></svg>
          <h3>{sig}</h3>
          {(['color', 'port'] as Kind[]).map(kind => {
            const value = kind === 'color' ? color : port
            const slot = `${sig}|${kind}`
            return <button key={kind} type="button" data-testid={`slot-${sig}-${kind}`} data-drop={slot}
              className={`ch-slot ch-slot-${kind}${value ? ' ch-slot-full' : ''}${kind === 'color' && value ? ` ch-slot-${value}` : ''}${drop.over === slot ? ' ch-slot-over' : ''}${held?.startsWith(`${kind}:`) && !value ? ' ch-slot-ready' : ''}`}
              aria-label={`${sig} ${kind === 'color' ? 'colour' : 'port'}: ${value ? label(kind, value) : 'empty'}`}
              onClick={() => tapSlot(sig, kind)}>
              <small>{kind === 'color' ? 'Colour' : 'Port'}</small>
              <strong>{value ? label(kind, value) : '—'}</strong>
            </button>
          })}
        </section>
      })}
    </div>
    <div className="ch-tray" aria-label="Cards to place">
      {(['color', 'port'] as Kind[]).map(kind => {
        const ports = puzzle.trayPorts ? puzzle.trayPorts.map(id => puzzle.ports.find(p => p.id === id)!) : puzzle.ports
        const left = (kind === 'color' ? puzzle.colors : ports).filter(x => !used(kind).has(x.id))
        return <div key={kind} className="ch-tray-row"><span>{kind === 'color' ? 'Colours' : 'Ports'}</span>
          {left.length ? left.map(x => token(kind, x.id)) : <em className="ch-tray-done">All placed.</em>}</div>
      })}
    </div>
    {drop.layer}
  </div>
}
