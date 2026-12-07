/**
 * Chapter 4 puzzle widgets: repairing the Star Compass (4.1: choose a plan, test the parts, mark the broken memory
 * blocks) and testing it (4.2: self-tests, then matching each signal to a port and a colour). They draw what the
 * engine says (test results, clue marks) and send drafts back; no answer checking here.
 */
import type { CompassRepairPuzzle, SignalMatchPuzzle } from '../contracts/chapter'
import type { Drafts, PublicPuzzle, PuzzleWidgetProps } from '../contracts/view'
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

  const pick = (sig: string, kind: 'port' | 'color', id: string) => onDraft({ ...draft, [kind]: { ...draft[kind], [sig]: draft[kind][sig] === id ? null : id } })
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
    <p className="ch-ev-help">Give each signal a port and a colour. Each port and each colour is used once.</p>
    <div className="ch-match-cards">
      {puzzle.signals.map(sig => {
        const color = draft.color[sig]
        return <section key={sig} className={`ch-match-card${color ? ` ch-match-${color}` : ''}`} aria-label={sig}>
          <h3>{sig}</h3>
          <div className="ch-match-row" role="group" aria-label={`${sig} port`}>
            {puzzle.ports.map(p => <button key={p.id} type="button" data-testid={`${sig}-port-${p.id}`} aria-pressed={draft.port[sig] === p.id}
              onClick={() => pick(sig, 'port', p.id)}>{p.label}</button>)}
          </div>
          <div className="ch-match-row" role="group" aria-label={`${sig} colour`}>
            {puzzle.colors.map(c => <button key={c.id} type="button" data-testid={`${sig}-color-${c.id}`} aria-pressed={color === c.id}
              className={`ch-swatch ch-swatch-${c.id}`} onClick={() => pick(sig, 'color', c.id)}>{c.label}</button>)}
          </div>
        </section>
      })}
    </div>
  </div>
}
