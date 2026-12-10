/**
 * Chapter 9 puzzle widgets: the crystal layers (9.1) and the two callers (9.2). They draw what the engine says
 * (stage, context.stack, context.calls, the draft's key) and send drafts and events back; no checking here.
 */
import type { CallerCheckPuzzle, LayerStackPuzzle } from '../contracts/chapter'
import type { Drafts, PublicPuzzle, PuzzleWidgetProps } from '../contracts/view'
import { Avatar } from './Avatar'
import { Cube, Face } from './CommandWidgets'

type Base = Omit<PuzzleWidgetProps, 'view'> & { view: PuzzleWidgetProps['view'] }

/** Layer colours follow the crystals: EARTH green, TIME blue, LIFE red. */
const LAYER_COLOR: Record<string, string> = { EARTH: '#3f9b55', TIME: '#3b7dd8', LIFE: '#d9534f' }
const EDGE: Record<string, [number, number]> = { N: [0, -0.5], S: [0, 0.5], E: [0.5, 0], W: [-0.5, 0] }

/** Layers drawn on one grid, top first in `ids`: the bottom is drawn first, so blocks hide what is under them. */
function LayerPicture({ ids, cells, size, label, target, misses }: { ids: string[]; cells: Record<string, Record<string, string>>; size: number; label: string; target?: Record<string, string> | null; misses?: string[] | null }) {
  const c = 28, pad = 4, w = size * c + pad * 2
  // A block hides everything under it, so a line under a block is not drawn at all (its ends would show round the block)
  const hidden = (id: string, k: string) => ids.slice(0, ids.indexOf(id)).some(above => cells[above]?.[k] === 'X')
  return <svg className="ch-layers-pic" viewBox={`0 0 ${w} ${w}`} role="img" aria-label={label}>
    <rect x="0" y="0" width={w} height={w} rx="6" fill="#0f1c2e" />
    {Array.from({ length: size + 1 }, (_, i) => <g key={i} stroke="#2c3e57">
      <line x1={pad} y1={pad + i * c} x2={pad + size * c} y2={pad + i * c} />
      <line x1={pad + i * c} y1={pad} x2={pad + i * c} y2={pad + size * c} />
    </g>)}
    {target && <g className="ch-layers-target" stroke="#f4e7a1" strokeWidth="3" strokeDasharray="3 4" strokeLinecap="round" opacity="0.75" data-testid="layers-target">
      {Object.entries(target).map(([k, v]) => {
        const cx = pad + Number(k[1]) * c + c / 2, cy = pad + Number(k[0]) * c + c / 2
        return [...v].map(e => <line key={k + e} x1={cx} y1={cy} x2={cx + EDGE[e][0] * c} y2={cy + EDGE[e][1] * c} />)
      })}
    </g>}
    {[...ids].reverse().map(id => <g key={id} data-layer={id}>
      {Object.entries(cells[id] ?? {}).filter(([k]) => !hidden(id, k)).map(([k, v]) => {
        const r = Number(k[0]), col = Number(k[1])
        const x = pad + col * c, y = pad + r * c, cx = x + c / 2, cy = y + c / 2
        const color = LAYER_COLOR[id] ?? '#ccc'
        if (v === 'X') return <rect key={k} x={x + 2} y={y + 2} width={c - 4} height={c - 4} rx="3" fill={color} />
        return <g key={k} stroke={color} strokeWidth="5" strokeLinecap="round">
          {[...v].map(e => <line key={e} x1={cx} y1={cy} x2={cx + EDGE[e][0] * c} y2={cy + EDGE[e][1] * c} />)}
          {v.length === 1 && <circle cx={cx} cy={cy} r="3.5" fill={color} stroke="none" />}
        </g>
      })}
    </g>)}
    {misses?.map(k => <rect key={`miss-${k}`} data-testid={`miss-${k}`} x={pad + Number(k[1]) * c + 1.5} y={pad + Number(k[0]) * c + 1.5} width={c - 3} height={c - 3} rx="4"
      fill="none" stroke="#ff5a4f" strokeWidth="2.5" />)}
  </svg>
}

export function LayerStack({ view, onDraft, onEvent }: Base) {
  const puzzle = view.puzzle as PublicPuzzle<LayerStackPuzzle>
  const draft = view.draft as Drafts['layer-stack']
  const stack = view.context.stack!
  const stage = view.context.stage
  const rules = <ul className="ch-layers-rules" aria-label="Rules on the Compass">{puzzle.rules.map(r => <li key={r}>{r}</li>)}</ul>
  const step = (n: number, text: string) => <p className="ch-key-step" data-testid="layers-step"><b>Step {n} of 3:</b> {text}</p>

  const place = (slot: number) => {
    const order = [...draft.order]
    if (!draft.pick) { order[slot] = null; return onDraft({ ...draft, order }) }
    const from = order.indexOf(draft.pick)
    if (from >= 0) order[from] = order[slot]
    order[slot] = draft.pick
    onDraft({ ...draft, order, pick: null })
  }
  const clue = stack.clue && <article className="ch-layers-clue" data-testid="layers-clue" aria-label={stack.clue.title}>
    <h3><Avatar speaker="ORION" /> {stack.clue.title}</h3>
    <blockquote>“{stack.clue.text}”</blockquote>
    <p>You found the crystals in this order: <b>{stack.clue.found.join(' → ')}</b></p>
  </article>
  const checklist = <section className="ch-layers-checklist" aria-label="The Compass's checklist" data-testid="checklist">
    <h3>Compass checklist</h3>
    {stack.checklist
      ? <ul>{stack.checklist.map(c => <li key={c.id} data-ok={c.count === null}>{c.count === null ? '✓' : '✗'} {c.text}{c.count !== null && `: ${c.count}`}</li>)}</ul>
      : <p className="ch-ev-help">Press Check and the Compass will test the stack.</p>}
  </section>

  // One page: the stack and the dotted loop on top, then the layers (each with Turn) and the slots
  if (puzzle.oneStep) {
    const stacked = stack.slots.filter((x): x is string => Boolean(x))
    const open = stage !== 'done'
    return <div className="ch-stack ch-layers">
      <p className="ch-key-step" data-testid="layers-step">Stack the three layers in the right order, and turn them until the lines make the dotted square.</p>
      {clue}
      {rules}
      <LayerPicture ids={stacked} cells={stack.cells} size={puzzle.size} label={`Stack: ${stacked.join(', ') || 'empty'}, top first`} target={stack.target} misses={stack.misses} />
      {stack.target && <p className="ch-ev-help ch-layers-legend"><span aria-hidden="true">┄</span> The dotted line is the loop the light has to make.</p>}
      {open && <p className="ch-ev-help">{draft.pick ? <>Now tap a slot for <b>{draft.pick}</b>.</> : 'Tap a layer, then tap a slot. Tap Turn to turn a layer.'}</p>}
      <div className="ch-layers-row" role="group" aria-label="Crystal layers">
        {puzzle.layers.map(l => <div key={l.id} className="ch-layers-pick">
          <button type="button" className="ch-layers-card" data-testid={`layer-${l.id}`} aria-pressed={draft.pick === l.id} disabled={!open}
            onClick={() => onDraft({ ...draft, pick: draft.pick === l.id ? null : l.id })}>
            <LayerPicture ids={[l.id]} cells={stack.cells} size={puzzle.size} label={`${l.label} layer`} />
            <b>{l.label}</b>{draft.order.includes(l.id) && <small>{puzzle.slots[draft.order.indexOf(l.id)]}</small>}
          </button>
          <button type="button" className="ch-layers-turn" data-testid={`turn-${l.id}`} disabled={!stack.movable.includes(l.id)}
            onClick={() => onEvent(`p.${puzzle.id}.turn:${l.id}`)}>Turn ↻</button>
        </div>)}
      </div>
      <ol className="ch-layers-slots" aria-label="Stack, top first">
        {puzzle.slots.map((name, i) => <li key={name}><button type="button" data-testid={`slot-${i}`} disabled={!open} onClick={() => place(i)}>
          <span>{name}</span><b>{draft.order[i] ?? '—'}</b></button></li>)}
      </ol>
      {checklist}
    </div>
  }

  if (stage === 'order') {
    return <div className="ch-stack ch-layers">
      {step(1, 'Which layer goes on top?')}
      {clue}
      {rules}
      <p className="ch-ev-help">{draft.pick ? <>Now tap a slot for <b>{draft.pick}</b>.</> : 'Tap a layer, then tap a slot.'}</p>
      <div className="ch-layers-row" role="group" aria-label="Crystal layers">
        {puzzle.layers.map(l => <button key={l.id} type="button" className="ch-layers-card" data-testid={`layer-${l.id}`} aria-pressed={draft.pick === l.id}
          onClick={() => onDraft({ ...draft, pick: draft.pick === l.id ? null : l.id })}>
          <LayerPicture ids={[l.id]} cells={stack.cells} size={puzzle.size} label={`${l.label} layer`} />
          <b>{l.label}</b>{draft.order.includes(l.id) && <small>{puzzle.slots[draft.order.indexOf(l.id)]}</small>}
        </button>)}
      </div>
      <ol className="ch-layers-slots" aria-label="Stack, top first">
        {puzzle.slots.map((name, i) => <li key={name}><button type="button" data-testid={`slot-${i}`} onClick={() => place(i)}>
          <span>{name}</span><b>{draft.order[i] ?? '—'}</b></button></li>)}
      </ol>
    </div>
  }

  const shown = stage === 'pair' ? stack.slots.slice(0, 2) : stack.slots
  const ids = shown.filter((x): x is string => Boolean(x))
  return <div className="ch-stack ch-layers">
    {stage === 'pair' ? step(2, 'Line up the top two layers.') : step(3, 'Put TIME underneath and make one loop.')}
    <LayerPicture ids={ids} cells={stack.cells} size={puzzle.size} label={`Stack: ${ids.join(', ')}, top first`} target={stack.target} misses={stack.misses} />
    {stack.target && <p className="ch-ev-help ch-layers-legend"><span aria-hidden="true">┄</span> The dotted line is the loop the light has to make.</p>}
    <div className="ch-layers-controls" role="group" aria-label="Turn and flip the layers">
      {ids.map((id, i) => {
        const locked = !stack.movable.includes(id) || stage === 'done'
        return <div key={id} className="ch-layers-control" data-layer={id}>
          <span className="ch-layers-name" style={{ borderColor: LAYER_COLOR[id] }}>{puzzle.slots[i]}: <b>{id}</b>{locked && <small> (locked)</small>}</span>
          <button type="button" data-testid={`turn-${id}`} disabled={locked} onClick={() => onEvent(`p.${puzzle.id}.turn:${id}`)}>Turn ↻</button>
          {stack.canFlip && <button type="button" data-testid={`flip-${id}`} disabled={locked} onClick={() => onEvent(`p.${puzzle.id}.flip:${id}`)}>Flip ⇋</button>}
        </div>
      })}
    </div>
    {checklist}
  </div>
}

export function CallerCheck({ view, onDraft, onEvent }: Base) {
  const puzzle = view.puzzle as PublicPuzzle<CallerCheckPuzzle>
  const draft = view.draft as Drafts['caller-check']
  const calls = view.context.calls!
  const stage = view.context.stage
  const asked = puzzle.questions.filter(q => calls.asked.includes(q.id))
  return <div className="ch-stack ch-talk ch-calls">
    <div className="ch-calls-row">
      {puzzle.callers.map(c => <article key={c.id} className="ch-talk-offer ch-caller" data-testid={`caller-${c.id}`} aria-label={c.label}>
        <h3><Avatar speaker={c.label.toUpperCase()} /> {c.label}</h3>
        {asked.map(q => <p key={q.id}><b>{q.label}</b><br />{q.replies[c.id]}</p>)}
        {calls.challenged && <p className="ch-caller-challenge"><b>Challenge:</b> {puzzle.challenge.replies[c.id]}</p>}
      </article>)}
    </div>
    {stage === 'ask' && <section className="ch-talk-group">
      <h3>Ask</h3>
      <div className="ch-talk-cards">
        {puzzle.questions.map(q => <button key={q.id} type="button" className="ch-talk-card" data-testid={`ask-${q.id}`}
          aria-pressed={calls.asked.includes(q.id)} onClick={() => onEvent(`p.${puzzle.id}.ask:${q.id}`)}>{q.label}</button>)}
        <button type="button" className="ch-talk-card ch-calls-challenge" data-testid="challenge" disabled={!calls.canChallenge}
          onClick={() => onEvent(`p.${puzzle.id}.challenge`)}>{puzzle.challenge.label}</button>
      </div>
    </section>}
    {calls.challenged && <>
      <article className="ch-calls-compass" aria-label="The Compass's challenge">
        <h3><Avatar speaker="COMPASS" /> New challenge</h3>
        <p><Face id={puzzle.challenge.top} /> on top, <Face id={puzzle.challenge.front} /> at the front. Which symbol is on the right?</p>
      </article>
      <div className="ch-key">
        <section className="ch-key-turn" aria-label="Your folded key">
          <Cube top={draft.cube.top} front={draft.cube.front} right={draft.cube.right} big />
          {stage === 'challenge' && <div className="ch-key-moves" role="group" aria-label="Turn the key">
            <button type="button" data-testid="roll-up" onClick={() => onEvent(`p.${puzzle.id}.roll:up`)}>Roll up ↑</button>
            <button type="button" data-testid="roll-down" onClick={() => onEvent(`p.${puzzle.id}.roll:down`)}>Roll down ↓</button>
            <button type="button" data-testid="roll-left" onClick={() => onEvent(`p.${puzzle.id}.roll:left`)}>← Turn left</button>
            <button type="button" data-testid="roll-right" onClick={() => onEvent(`p.${puzzle.id}.roll:right`)}>Turn right →</button>
          </div>}
        </section>
      </div>
      <section className="ch-talk-group" aria-label="The right side shows">
        <h3>The right side shows</h3>
        <div className="ch-calls-picks">
          {puzzle.faces.map(f => <button key={f} type="button" className="ch-talk-card" data-testid={`symbol-${f}`} aria-pressed={draft.symbol === f}
            disabled={stage !== 'challenge'} onClick={() => onDraft({ ...draft, symbol: f })}>{f}</button>)}
        </div>
      </section>
      <section className="ch-talk-group" aria-label="The real Dr. Orion is">
        <h3>The real Dr. Orion is</h3>
        <div className="ch-calls-picks">
          {puzzle.callers.map(c => <button key={c.id} type="button" className="ch-talk-card" data-testid={`pick-${c.id}`} aria-pressed={draft.caller === c.id}
            disabled={stage !== 'challenge'} onClick={() => onDraft({ ...draft, caller: c.id })}>{c.label}</button>)}
        </div>
      </section>
    </>}
  </div>
}
