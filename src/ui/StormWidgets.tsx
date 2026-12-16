/**
 * Chapter 10 puzzle widgets (the solar storm). They draw what the engine says (context and draft) and send the
 * player's moves back as drafts or events; every rule and result comes from src/engine/storm.ts.
 */
import type {
  CoveragePuzzle, CrisisPuzzle, ForecastPuzzle, OverridePuzzle, PowerGridPuzzle, SchedulePuzzle, TilingPuzzle, ViewsPuzzle,
} from '../contracts/chapter'
import type { Drafts, PublicPuzzle, PuzzleWidgetProps } from '../contracts/view'
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { laneOrder, packLane, pieceSquares, turnInPlace, turnShape } from '../engine/storm'
import './storm-steps.css'

type Base = Omit<PuzzleWidgetProps, 'view'> & { view: PuzzleWidgetProps['view'] }
const toggle = (xs: string[], x: string) => (xs.includes(x) ? xs.filter(y => y !== x) : [...xs, x])

// ---------- 10.1
/** A picture for who said it, so a nine-year-old can tell the speakers apart at a glance. */
function sourceIcon(source: string) {
  if (/satellite/i.test(source)) return '🛰️'
  if (/station/i.test(source)) return '📡'
  if (/weather/i.test(source)) return '☀️'
  if (/NAVIGATOR/.test(source)) return '🖥️'
  return '🤖'
}
const BIN_ICON: Record<string, string> = { seen: '🔍', forecast: '🔮', old: '🕰️' }
const COINS = { none: 'None', small: 'Low', big: 'High' }

/** "Step 2 of 4" and the step's title, from the puzzle's steps and the step the engine says the child is on. */
function StepBar({ steps, step }: { steps: { id: string; title: string }[]; step?: string }) {
  const at = Math.max(0, steps.findIndex(x => x.id === step))
  return <header className="ch-steps" data-testid="step-bar">
    <ol aria-hidden="true">{steps.map((x, i) => <li key={x.id} data-state={i < at ? 'done' : i === at ? 'now' : undefined} />)}</ol>
    <p><b>Step {at + 1} of {steps.length}</b> {steps[at]?.title}</p>
  </header>
}

export function Forecast({ view, onDraft }: Base) {
  const p = view.puzzle as PublicPuzzle<ForecastPuzzle>
  const d = view.draft as Drafts['forecast']
  const stage = view.context.stage
  // A card answered right stays on screen with its result until the player taps Next
  const [held, setHeld] = useState<string | null>(null)
  const next = <button type="button" className="ch-fc-next" data-testid="fc-next" onClick={() => setHeld(null)}>Next ⏩</button>
  if (stage === 'sort') {
    const sorting = view.context.sorting ?? { current: null, right: [], tried: null }
    const done = held && sorting.right.includes(held) ? held : null
    const card = p.cards.find(c => c.id === (done ?? sorting.current))
    return <div className="ch-stack ch-talk ch-storm ch-fc">
      <StepBar steps={p.steps} step="sort" />
      <ol className="ch-fc-dots" aria-label={`${sorting.right.length} of ${p.cards.length} cards sorted`}>
        {p.cards.map(c => <li key={c.id} data-state={sorting.right.includes(c.id) ? 'done' : c.id === sorting.current ? 'now' : undefined} />)}
      </ol>
      {card
        ? <article key={card.id} className="ch-fc-card" data-testid={`card-${card.id}`} data-tried={(!done && sorting.tried) || undefined} data-right={done ? true : undefined}>
          <p className="ch-fc-from"><span aria-hidden="true">{sourceIcon(card.source)}</span>{card.source} says:</p>
          <p className="ch-fc-text">“{card.text}”</p>
          {done ? <p className="ch-fc-ask">✓ Right: {p.buckets.find(b => b.id === d.sort[done])?.label}</p> : <p className="ch-fc-ask">Which box does it go in?</p>}
          {done && next}
        </article>
        : <article className="ch-fc-card ch-fc-all"><p className="ch-fc-text">All six cards are sorted. Tap Continue.</p></article>}
      <div className="ch-fc-bins">
        {p.buckets.map(b => <button key={b.id} type="button" className="ch-fc-bin" data-bin={b.id} disabled={!card || Boolean(done)}
          data-testid={card ? `sort-${card.id}-${b.id}` : `bin-${b.id}`} data-tried={(!done && sorting.tried === b.id) || undefined}
          onClick={() => { if (!card) return; setHeld(card.id); onDraft({ ...d, sort: { ...d.sort, [card.id]: b.id } }) }}>
          <span className="ch-fc-bin-icon" aria-hidden="true">{BIN_ICON[b.id] ?? '📦'}</span>
          <b>{b.label}</b>
          <small>{b.desc}</small>
          <span className="ch-fc-chips">{p.cards.filter(c => sorting.right.includes(c.id) && d.sort[c.id] === b.id)
            .map(c => <span key={c.id} title={c.text}>{sourceIcon(c.source)}</span>)}</span>
        </button>)}
      </div>
    </div>
  }
  const f = view.context.forecast
  const deciding = view.context.deciding ?? { current: null, done: [], tried: null }
  const decided = held && deciding.done.includes(held) ? held : null
  const act = p.actions.find(a => a.id === (decided ?? deciding.current))
  const choose = (id: string, choice: 'do' | 'skip') => {
    setHeld(id)
    onDraft({
      ...d, picks: [...d.picks.filter(x => x !== id), ...(choice === 'do' ? [id] : [])],
      skip: [...(d.skip ?? []).filter(x => x !== id), ...(choice === 'skip' ? [id] : [])],
    })
  }
  const pile = (ids: string[]) => p.actions.filter(a => deciding.done.includes(a.id) && ids.includes(a.id))
  return <div className="ch-stack ch-talk ch-storm ch-fc">
    <StepBar steps={p.steps} step="prepare" />
    <ol className="ch-fc-dots" aria-label={`${deciding.done.length} of ${p.actions.length} ideas decided`}>
      {p.actions.map(a => <li key={a.id} data-state={deciding.done.includes(a.id) ? 'done' : a.id === deciding.current ? 'now' : undefined} />)}
    </ol>
    {act
      ? <article key={act.id} className="ch-fc-card ch-fc-idea" data-testid={`idea-${act.id}`} data-tried={(!decided && deciding.tried) || undefined} data-right={decided ? true : undefined}>
        <p className="ch-fc-from"><span aria-hidden="true">💡</span>Idea {p.actions.findIndex(a => a.id === act.id) + 1} of {p.actions.length}</p>
        <p className="ch-fc-text">{act.label}</p>
        <p className="ch-fc-tags">
          <span data-cost={act.cost}>Cost: {COINS[act.cost]}</span>
          <span data-undo={act.undo}>{act.undo ? '↩ Can undo' : '⛔ Can’t undo'}</span>
        </p>
        {decided ? <><p className="ch-fc-ask">✓ {d.picks.includes(decided) ? 'Doing it now' : 'Not now'}</p>{next}</>
          : <div className="ch-fc-decide">
          <button type="button" data-testid={`do-${act.id}`} data-choice="do" data-tried={deciding.tried === 'do' || undefined}
            onClick={() => choose(act.id, 'do')}><span aria-hidden="true">✅</span>Do it now</button>
          <button type="button" data-testid={`skip-${act.id}`} data-choice="skip" data-tried={deciding.tried === 'skip' || undefined}
            onClick={() => choose(act.id, 'skip')}><span aria-hidden="true">✋</span>Not now</button>
        </div>}
      </article>
      : <article className="ch-fc-card ch-fc-all"><p className="ch-fc-text">{stage === 'done' ? 'All ready.' : 'Every idea is decided. Tap Check.'}</p></article>}
    <div className="ch-fc-piles">
      <section aria-label="Doing now"><h3>✅ Doing now</h3><ul>{pile(d.picks).map(a => <li key={a.id}>{a.label}</li>)}</ul></section>
      <section aria-label="Not now"><h3>✋ Not now</h3><ul>{pile(d.skip ?? []).map(a => <li key={a.id}>{a.label}</li>)}</ul></section>
    </div>
    {f && <section className="ch-fc-checks" aria-label="Strong-storm checklist">
      <h3>⚡ If the storm is strong, are we ready?</h3>
      <ul>{f.checks.map(c => <li key={c.id} data-ok={c.ok}><span aria-hidden="true">{c.ok ? '✓' : '✗'}</span>{c.text}</li>)}</ul>
    </section>}
  </div>
}

// ---------- 10.2
const PLACE_ICON: Record<string, string> = { hospital: '🏥', water: '🚰', shelter: '🏠', radio: '📡', harbor: '⛺', mall: '🛍️', lights: '💡', fire: '🚒' }
const KIND = { medical: '❤️ People get medical help here', sleep: '🛏️ People sleep here' }
export function PowerGrid({ view, onDraft, onEvent }: Base) {
  const p = view.puzzle as PublicPuzzle<PowerGridPuzzle>
  const d = view.draft as Drafts['power-grid']
  const stage = view.context.stage
  const grid = view.context.grid
  const name = (id: string) => p.places.find(x => x.id === id)?.label ?? id
  const short = (id: string) => name(id).replace(/ \(.*\)$/, '')
  const icon = (id: string) => <span className="ch-pg-icon" aria-hidden="true">{PLACE_ICON[id] ?? '🏢'}</span>
  if (stage === 'spot') return <div className="ch-stack ch-talk ch-storm ch-pg">
    <StepBar steps={p.steps} step="spot" />
    <div className="ch-pg-lists">
      <section className="ch-pg-plan" aria-label="NAVIGATOR's plan">
        <h3>🖥️ NAVIGATOR's plan<small>Old list · {p.planDate}</small></h3>
        <ul>{p.plan.map(id => <li key={id}>{icon(id)}{name(id)}</li>)}</ul>
      </section>
      <section className="ch-pg-new" aria-label="New list">
        <h3>📋 New list<small>{p.listDate}</small></h3>
        <div>{p.places.map(x => <button key={x.id} type="button" data-testid={`missed-${x.id}`}
          aria-pressed={d.missed.includes(x.id)} data-tried={d.tried === x.id || undefined}
          onClick={() => onDraft({ ...d, missed: toggle(d.missed, x.id) })}>
          {icon(x.id)}<span>{name(x.id)}</span>
          {d.missed.includes(x.id) && <em>Not in the plan!</em>}</button>)}</div>
      </section>
    </div>
  </div>
  const used = grid?.used ?? 0
  const cells = p.places.filter(x => d.on.includes(x.id)).flatMap(x => Array.from({ length: x.units }, () => x.id))
  return <div className="ch-stack ch-talk ch-storm ch-pg">
    <StepBar steps={p.steps} step={view.context.step} />
    {view.context.stepDone && <div className="ch-step-done" role="status"><p>✓ This step is done.</p>
      <button type="button" className="ch-fc-next" data-testid="grid-next" onClick={() => onEvent(`p.${p.id}.next`)}>Next step ⏩</button></div>}
    <section className="ch-pg-battery" aria-label={`Power used: ${used} of ${p.total}`} data-testid="grid-meter">
      <p><b>🔋 Power</b> Used {used} of {p.total} · Left {grid?.spare ?? p.total}</p>
      <ol>{Array.from({ length: p.total }, (_, i) => <li key={i} data-on={cells[i] ? true : undefined} title={cells[i] ? short(cells[i]) : 'Free'}>
        {cells[i] ? PLACE_ICON[cells[i]] : ''}</li>)}</ol>
    </section>
    <div className="ch-pg-places">{p.places.map(x => {
      const on = d.on.includes(x.id)
      return <button key={x.id} type="button" data-testid={`on-${x.id}`} aria-pressed={on}
        disabled={stage === 'done'} data-tried={d.tried === x.id || undefined}
        onClick={() => onDraft({ ...d, on: toggle(d.on, x.id) })}>
        {icon(x.id)}
        <span className="ch-pg-name">{name(x.id)}</span>
        <span className="ch-pg-switch" aria-hidden="true">{on ? 'ON' : 'OFF'}</span>
        <span className="ch-pg-units">{'⚡'.repeat(x.units)} {x.units} unit{x.units > 1 ? 's' : ''}</span>
        {x.kind && <span className="ch-pg-kind">{KIND[x.kind]}</span>}
        {x.needs && <span className="ch-pg-needs" data-ok={d.on.includes(x.needs) || undefined}>Needs: {PLACE_ICON[x.needs]} {short(x.needs)}</span>}
      </button>
    })}</div>
  </div>
}

// ---------- 10.3
const PLATE_COLOR = ['#5b8fb9', '#d98a3d', '#c4674f', '#6aa56e', '#9b7cc4', '#c9a43b']
/** Gap between the squares of the box (px), as in .ch-storm-tiles. */
const GAP = 3
/** Plates lying beside the box are drawn this much smaller than on the box. */
const MINI = 0.55
function Shape({ cells, turn, size, color }: { cells: [number, number][]; turn: number; size: number; color: string }) {
  const shape = turnShape(cells, turn)
  const rows = Math.max(...shape.map(x => x[0])) + 1, cols = Math.max(...shape.map(x => x[1])) + 1
  return <svg width={cols * size} height={rows * size} aria-hidden="true">
    {shape.map(([r, c], i) => <rect key={i} x={c * size + 1} y={r * size + 1} width={size - 2} height={size - 2} rx={3} fill={color}
      stroke="#0006" />)}
  </svg>
}
type Drag = { id: string; grab: number; x: number; y: number; moved: boolean; sx: number; sy: number }
type Spot = { x: number; y: number }
/**
 * 10.3: the plates lie beside the box. Drag one anywhere: onto the box it snaps into place when it fits, beside the
 * box it stays where it is dropped, and a drop where it does not fit sends it back. Each plate has its own turn
 * button. A tap (no drag) picks a plate up and a tap on a square puts it down, for players who cannot drag.
 */
export function Tiling({ view, onDraft }: Base) {
  const p = view.puzzle as PublicPuzzle<TilingPuzzle>
  const d = view.draft as Drafts['tiling']
  const tiles = view.context.tiles!
  const done = view.context.stage === 'done'
  const [drag, setDrag] = useState<Drag | null>(null)
  const [spots, setSpots] = useState<Record<string, Spot>>({})
  const [pitch, setPitch] = useState(44)
  const [sideW, setSideW] = useState(160)
  const board = useRef<HTMLDivElement>(null)
  const side = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // The size of one square of the box, so a dragged plate is drawn at the size it will have on the box
    const measure = () => {
      const w = board.current?.querySelector('[data-cell]')?.getBoundingClientRect().width
      if (w) setPitch(w + GAP)
      if (side.current) setSideW(side.current.clientWidth)
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])
  const fixed = (id: string) => Boolean(p.given?.[id])
  const color = (id: string) => PLATE_COLOR[p.pieces.findIndex(x => x.id === id) % PLATE_COLOR.length]
  const piece = (id: string) => p.pieces.find(x => x.id === id)!
  const loose = p.pieces.filter(x => !fixed(x.id))
  const mini = Math.round(pitch * MINI)
  // Where each plate lies beside (or, on a phone, below) the box until it is moved: as many columns as fit, top to bottom
  const cols = Math.min(loose.length, Math.max(1, Math.floor((sideW - 6) / (3 * mini + 22))))
  const rows = (id: string) => Math.max(...turnShape(piece(id).cells, d.turns[id]).map(c => c[0])) + 1
  const stackY = (k: number) => loose.filter((_, j) => j % cols === k % cols && j < k).reduce((n, x) => n + rows(x.id) * mini + 18, 10)
  const home = (id: string): Spot => {
    if (spots[id]) return spots[id]
    const k = loose.findIndex(x => x.id === id)
    return { x: 6 + (k % cols) * (3 * mini + 22), y: stackY(k) }
  }
  const lying = loose.filter(x => !d.placed[x.id])
  const sideH = lying.length ? Math.max(...lying.map(x => (spots[x.id]?.y ?? stackY(loose.indexOf(x))) + rows(x.id) * mini + 8)) : 0
  // Where the plate's first square goes when its `grab`-th square is over the square r, c
  const anchorFor = (id: string, grab: number, r: number, c: number) => {
    const shape = turnShape(piece(id).cells, d.turns[id])
    return { r: r - (shape[grab][0] - shape[0][0]), c: c - (shape[grab][1] - shape[0][1]), turn: d.turns[id] }
  }
  const fits = (id: string, at: { r: number; c: number; turn: number }) => pieceSquares(piece(id).cells, at).every(([y, x]) =>
    y >= 0 && x >= 0 && y < p.size && x < p.size && !(y === p.vent[0] && x === p.vent[1]) &&
    (tiles.cells[`${y}${x}`] ?? []).every(o => o === id))
  const cellAt = (x: number, y: number): [number, number] | null => {
    const el = document.elementFromPoint(x, y)?.closest('[data-cell]') as HTMLElement | null
    if (!el || !board.current?.contains(el)) return null
    const [r, c] = el.dataset.cell!.split(',').map(Number)
    return [r, c]
  }
  const over = drag?.moved ? cellAt(drag.x, drag.y) : null
  const ghost = drag && over ? pieceSquares(piece(drag.id).cells, anchorFor(drag.id, drag.grab, ...over)) : []
  const ghostOk = drag && over ? fits(drag.id, anchorFor(drag.id, drag.grab, ...over)) : false
  const start = (e: ReactPointerEvent, id: string, grab: number) => {
    if (done || fixed(id)) return
    e.preventDefault()
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
    setDrag({ id, grab, x: e.clientX, y: e.clientY, moved: false, sx: e.clientX, sy: e.clientY })
  }
  const move = (e: ReactPointerEvent) => {
    if (!drag) return
    setDrag({ ...drag, x: e.clientX, y: e.clientY, moved: drag.moved || Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6 })
  }
  const end = (e: ReactPointerEvent) => {
    if (!drag) return
    setDrag(null)
    // A tap: pick the plate up (or put it down again)
    if (!drag.moved) return onDraft({ ...d, pick: d.pick === drag.id ? null : drag.id })
    const cell = cellAt(e.clientX, e.clientY)
    if (cell) {
      const at = anchorFor(drag.id, drag.grab, ...cell)
      if (fits(drag.id, at)) onDraft({ ...d, placed: { ...d.placed, [drag.id]: at }, pick: null })
      return
    }
    // Beside the box: the plate stays where it was dropped (its grabbed square under the finger)
    const area = side.current?.getBoundingClientRect()
    if (!area || e.clientX < area.left || e.clientX > area.right || e.clientY < area.top || e.clientY > area.bottom) return
    const shape = turnShape(piece(drag.id).cells, d.turns[drag.id])
    const w = (Math.max(...shape.map(c => c[1])) + 1) * mini, h = (Math.max(...shape.map(c => c[0])) + 1) * mini
    const x = Math.min(Math.max(0, e.clientX - area.left - (shape[drag.grab][1] + .5) * mini), area.width - w)
    const y = Math.min(Math.max(0, e.clientY - area.top - (shape[drag.grab][0] + .5) * mini), area.height - h)
    setSpots({ ...spots, [drag.id]: { x, y } })
    if (d.placed[drag.id]) onDraft({ ...d, placed: { ...d.placed, [drag.id]: null }, pick: null })
  }
  const tapCell = (r: number, c: number) => {
    if (!d.pick) return
    const at = { r, c, turn: d.turns[d.pick] }
    if (fits(d.pick, at)) onDraft({ ...d, placed: { ...d.placed, [d.pick]: at }, pick: null })
  }
  // A plate on the box turns where it lies, even if it then does not fit (it goes red until moved or turned again)
  const turn = (id: string) => {
    const at = d.placed[id]
    if (!at) return onDraft({ ...d, turns: { ...d.turns, [id]: d.turns[id] + 1 } })
    const next = turnInPlace(p, piece(id).cells, at)
    onDraft({ ...d, placed: { ...d.placed, [id]: next }, turns: { ...d.turns, [id]: next.turn } })
  }
  // Where the turn button of a plate on the box goes: the top-right corner of its top row
  const turnSpot = (id: string) => {
    const sq = pieceSquares(piece(id).cells, d.placed[id]!)
    const top = Math.min(...sq.map(x => x[0]))
    const right = Math.max(...sq.filter(x => x[0] === top).map(x => x[1]))
    return { left: 4 + (right + 1) * pitch - GAP - 25, top: 4 + top * pitch + 3 }
  }
  return <div className="ch-stack ch-talk ch-storm ch-tile" onPointerMove={move} onPointerUp={end} onPointerCancel={() => setDrag(null)}>
    <p className="ch-tile-help">Drag the plates onto the box. Drag one off the box to move it back.</p>
    <div className="ch-tile-table">
      <div ref={board} className="ch-storm-tiles" role="group" aria-label="Control box">
        {Array.from({ length: p.size }, (_, r) => Array.from({ length: p.size }, (_, c) => {
          const vent = r === p.vent[0] && c === p.vent[1]
          const on = (tiles.cells[`${r}${c}`] ?? []).find(id => !(drag?.moved && id === drag.id))
          const bolted = Boolean(on && fixed(on))
          const preview = ghost.some(([y, x]) => y === r && x === c)
          const label = vent ? 'Vent' : on ? `plate ${piece(on).label}` : 'empty'
          return <button key={`${r}${c}`} type="button" data-testid={`cell-${r}${c}`} data-cell={`${r},${c}`} disabled={done}
            aria-label={`Row ${r + 1}, column ${c + 1}, ${label}${bolted ? ', fixed' : ''}`}
            data-piece={on} data-vent={vent || undefined} data-fixed={bolted || undefined}
            data-bad={(tiles.cells[`${r}${c}`] ?? []).some(id => tiles.clash.includes(id) && !(drag?.moved && id === drag.id)) || undefined}
            data-preview={preview ? (ghostOk ? 'plate' : 'invalid') : undefined}
            style={on && !bolted ? { background: color(on) } : undefined}
            onPointerDown={e => { if (on && !bolted) start(e, on, pieceSquares(piece(on).cells, d.placed[on]!).findIndex(([y, x]) => y === r && x === c)) }}
            onClick={() => { if (!on) tapCell(r, c) }}>{vent && !on ? 'Vent' : ''}</button>
        }))}
        {!done && loose.filter(x => d.placed[x.id] && !(drag?.moved && drag.id === x.id)).map(x =>
          <button key={x.id} type="button" className="ch-tile-turn" data-testid={`turn-${x.id}`} aria-label={`Turn plate ${x.label}`}
            style={turnSpot(x.id)} onClick={() => turn(x.id)}>↻</button>)}
      </div>
      {!done && <div ref={side} className="ch-tile-side" role="group" aria-label="Plates" style={{ minHeight: sideH }}>
        {!lying.length && <p className="ch-tile-empty">All plates are on the box.</p>}
        {loose.filter(x => !d.placed[x.id] && !(drag?.moved && drag.id === x.id)).map(x => {
          const at = home(x.id)
          return <div key={x.id} className="ch-tile-loose" style={{ left: at.x, top: at.y }}>
            <button type="button" className="ch-tile-plate" data-testid={`piece-${x.id}`} aria-pressed={d.pick === x.id} aria-label={`Plate ${x.label}`}
              onPointerDown={e => {
                // Which square of the plate the finger is on
                const box = e.currentTarget.querySelector('svg')!.getBoundingClientRect()
                const r = Math.floor((e.clientY - box.top) / mini), c = Math.floor((e.clientX - box.left) / mini)
                const grab = turnShape(x.cells, d.turns[x.id]).findIndex(([y, z]) => y === r && z === c)
                start(e, x.id, grab < 0 ? 0 : grab)
              }}>
              <Shape cells={x.cells} turn={d.turns[x.id]} size={mini} color={color(x.id)} />
            </button>
            <button type="button" className="ch-tile-turn" data-testid={`turn-${x.id}`} aria-label={`Turn plate ${x.label}`}
              onClick={() => turn(x.id)}>↻</button>
          </div>
        })}
      </div>}
    </div>
    <p className="ch-storm-meter">Open squares: {tiles.open}</p>
    {drag?.moved && (() => {
      const shape = turnShape(piece(drag.id).cells, d.turns[drag.id])
      return <div className="ch-tile-float" aria-hidden="true"
        style={{ left: drag.x - (shape[drag.grab][1] + .5) * pitch, top: drag.y - (shape[drag.grab][0] + .5) * pitch }}>
        <Shape cells={piece(drag.id).cells} turn={d.turns[drag.id]} size={pitch} color={color(drag.id)} />
      </div>
    })()}
  </div>
}

// ---------- 10.4
const JOB_ICON: Record<string, [string, string]> = {
  'gen-check': ['🔍', 'Check gens'], 'gen-fuel': ['⛽', 'Fuel'], 'harbor-gen': ['🚚', 'Gen to Harbor'], trees: ['🌳', 'Branches'],
  radios: ['📻', 'Radios'], shield: ['🛡️', 'Shield'], dishes: ['📡', 'Dishes'], sirens: ['🔔', 'Sirens'],
}
const CREW_ICON: Record<string, string> = { power: '⚡', tech: '🛠️' }
const JOB_PROBLEM = { clash: ['⛔', 'Two jobs at once'], order: ['⏳', 'Starts too early'], late: ['⏰', 'Finishes too late'] } as const
type JobDrag = { id: string; pointer: number; sx: number; sy: number; x: number; y: number; moved: boolean }

export function Schedule({ view, onDraft }: Base) {
  // The engine helpers only read the public schedule fields.
  const p = view.puzzle as SchedulePuzzle
  const d = view.draft as Drafts['schedule']
  const jobs = view.context.jobs ?? {}
  const done = view.context.stage === 'done'
  const [drag, setDrag] = useState<JobDrag | null>(null)
  const [wrong, setWrong] = useState('')
  const task = (id: string) => p.tasks.find(t => t.id === id)!
  const width = Math.max(p.to - p.from, ...p.crews.map(c =>
    p.tasks.reduce((n, t) => n + (t.crew === c.id ? t.hours : 0), 0)))
  const pct = (n: number) => n / width * 100 + '%'
  const order = (crew: string) => laneOrder(p, d.starts, crew)
  const place = (id: string, index: number | null) => {
    const crew = task(id).crew
    const ids = order(crew).filter(key => key !== id)
    if (index !== null) ids.splice(index, 0, id)
    return packLane(p, d.starts, crew, ids)
  }
  const commit = (starts: typeof d.starts) => {
    setWrong('')
    onDraft({ ...d, starts, pick: null })
  }
  const reject = (id: string) => setWrong(p.crews.find(c => c.id === task(id).crew)!.label)
  // A tap only opens or closes the job's details; jobs move by dragging.
  const tap = (id: string) => {
    setWrong('')
    onDraft({ ...d, pick: d.pick === id ? null : id })
  }
  // Hit-test against the saved positions so shifting cards cannot move the drop target.
  const target = (id: string, x: number, y: number) => {
    const el = document.elementFromPoint(x, y)
    if (el?.closest('[data-tray]')) return place(id, null)
    const row = el?.closest<HTMLElement>('[data-track]')
    if (!row) return
    const crew = task(id).crew
    if (row.dataset.track !== crew) return 'wrong'
    const rect = row.getBoundingClientRect()
    const h = p.from + width * (x - rect.left) / rect.width
    const ids = order(crew)
    const index = ids.findIndex(key => {
      const start = d.starts[key]!
      return h < start + task(key).hours * (d.starts[id] == null ? .5 : 1)
    })
    return place(id, index < 0 ? ids.length : index)
  }
  const moving = drag?.moved ? drag : null
  const preview = moving && target(moving.id, moving.x, moving.y)
  const starts = preview && preview !== 'wrong' ? preview : d.starts
  const focus = moving?.id ?? d.pick
  const sel = focus && task(focus)
  const card = (t: SchedulePuzzle['tasks'][number]) => {
    const id = t.id, start = starts[id], waiting = d.starts[id] == null
    const bad = !moving && jobs[id]
    const [icon, name] = JOB_ICON[id] ?? ['🧰', t.label]
    return <button type="button" key={id} data-crew={t.crew} data-testid={`job-${id}`}
      className="ch-shift" disabled={done} aria-pressed={d.pick === id}
      aria-label={`${t.label}, ${start == null ? 'not on the plan' : start + ':00 to ' + (start + t.hours) + ':00'}${bad ? ', ' + JOB_PROBLEM[bad][1] : ''}`}
      data-bad={bad || undefined} data-lifted={moving?.id === id || undefined}
      style={waiting ? undefined : { left: pct((start ?? d.starts[id]!) - p.from), width: pct(t.hours) }}
      onPointerDown={e => {
        if (!e.isPrimary || e.button !== 0) return
        e.preventDefault()
        e.currentTarget.setPointerCapture(e.pointerId)
        setWrong('')
        setDrag({ id, pointer: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, moved: false })
      }}
      onClick={e => { e.stopPropagation(); if (!e.detail) tap(id) }}>
      {bad && <em className="ch-job-bad" aria-hidden="true">{JOB_PROBLEM[bad][0]}</em>}
      <b>{icon}</b><span>{name}</span>
      <small data-must={t.must || undefined}>{t.must ? 'Must' : 'Extra'}</small>
      <small>by {t.by}{waiting && ' · ' + t.hours + 'h'}</small>
    </button>
  }
  return <div className="ch-stack ch-talk ch-storm ch-sched"
    onPointerCancel={() => setDrag(null)}
    onPointerMove={e => {
      if (drag?.pointer === e.pointerId) setDrag({ ...drag, x: e.clientX, y: e.clientY,
        moved: drag.moved || Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6 })
    }}
    onPointerUp={e => {
      if (!drag || drag.pointer !== e.pointerId) return
      setDrag(null)
      if (!drag.moved) return tap(drag.id)
      const next = target(drag.id, e.clientX, e.clientY)
      if (next === 'wrong') reject(drag.id)
      else if (next) commit(next)
    }}>
    <p className="ch-tile-help">Drag a job to move it · Tap a job to read about it</p>
    <div className="ch-roster" style={{ '--storm': pct(p.to - p.from) } as React.CSSProperties}>
      <div className="ch-sched-clock" aria-hidden="true">{Array.from({ length: Math.min(width, p.to - p.from) + 1 }, (_, i) =>
        <span key={i} style={{ left: pct(i) }} data-storm={p.from + i === p.to || undefined}>{p.from + i === p.to ? '⛈️ 18' : p.from + i}</span>)}</div>
      {p.crews.map(c => {
        const mine = moving && sel && sel.crew === c.id
        const lane = p.tasks.filter(t => t.crew === c.id && d.starts[t.id] != null)
        return <section key={c.id} data-track={c.id} data-crew={c.id} data-active={mine || undefined}>
          <h3>{CREW_ICON[c.id]} {c.label}</h3>
          <div className="ch-queue">
            {lane.map(card)}
            {mine && starts !== d.starts && starts[moving.id] != null &&
              <i style={{ left: pct(starts[moving.id]! - p.from), width: pct(task(moving.id).hours) }} />}
          </div>
        </section>
      })}
    </div>
    {!done && <section data-tray="" data-testid="tray" data-active={moving && d.starts[moving.id] != null || undefined}
      data-over={moving && starts[moving.id] == null || undefined}>
      <strong>Not on the plan</strong>
      {p.tasks.filter(t => d.starts[t.id] == null).map(card)}
    </section>}
    {wrong && <p role="status">This is a {wrong} job.</p>}
    {sel && !moving && !done && <div className="ch-sched-info" data-testid="job-info" data-crew={sel.crew}>
      <strong>{JOB_ICON[sel.id]?.[0]} {sel.label}</strong>
      <ul>
        <li>{sel.must ? '⭐ Must do' : '➕ Extra'} · {sel.hours} {sel.hours === 1 ? 'hour' : 'hours'}</li>
        {sel.by < p.to && <li>⏰ Finish by {sel.by}:00</li>}
        {sel.after && <li>⏳ After “{task(sel.after).label}”</li>}
        {jobs[sel.id] && <li role="status">{JOB_PROBLEM[jobs[sel.id]!].join(' ')}</li>}
      </ul>
    </div>}
    {moving && <div className="ch-carry" data-crew={task(moving.id).crew}
      style={{ left: moving.x, top: moving.y }}>{JOB_ICON[moving.id]?.join(' ')}</div>}
  </div>
}

// ---------- 10.5
type BoxDrag = { from: string | null; pointer: number; sx: number; sy: number; x: number; y: number; moved: boolean }
export function Coverage({ view, onDraft }: Base) {
  const p = view.puzzle as PublicPuzzle<CoveragePuzzle>
  const d = view.draft as Drafts['coverage']
  const cover = view.context.cover!
  const done = view.context.stage === 'done'
  const svg = useRef<SVGSVGElement>(null)
  const [drag, setDrag] = useState<BoxDrag | null>(null)
  const u = 34, pad = 18
  const at = (n: number) => pad + n * u
  // The free, dry mast nearest the pointer, if the pointer is close enough to it.
  const mastAt = (x: number, y: number, from: string | null) => {
    const m = svg.current?.getScreenCTM()
    if (!m) return null
    const q = new DOMPoint(x, y).matrixTransform(m.inverse())
    const near = p.spots.filter(s => !s.flooded && (s.id === from || !d.sites.includes(s.id)))
      .map(s => ({ id: s.id, far: Math.hypot(at(s.x) - q.x, at(s.y) - q.y) }))
      .sort((a, b) => a.far - b.far)[0]
    return near && near.far < u * .9 ? near.id : null
  }
  const moving = drag?.moved ? drag : null
  const over = moving && mastAt(moving.x, moving.y, moving.from)
  const shown = moving ? d.sites.filter(s => s !== moving.from) : d.sites
  const grab = (from: string | null) => (e: ReactPointerEvent) => {
    if (done || !e.isPrimary || e.button !== 0) return
    e.preventDefault()
    ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
    setDrag({ from, pointer: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, moved: false })
  }
  const spot = (id: string) => p.spots.find(s => s.id === id)!
  const ring = (id: string, dashed?: boolean) => <circle key={`c${id}`} cx={at(spot(id).x)} cy={at(spot(id).y)} r={p.radius * u}
    fill={dashed ? 'rgba(255,212,92,.12)' : 'rgba(110,200,180,.15)'} stroke={dashed ? '#ffd45c' : '#6ec8b4'} strokeDasharray={dashed ? '6 4' : undefined} />
  const left = p.devices - d.sites.length
  return <div className="ch-stack ch-talk ch-storm ch-radios"
    onPointerCancel={() => setDrag(null)}
    onPointerMove={e => {
      if (drag?.pointer === e.pointerId) setDrag({ ...drag, x: e.clientX, y: e.clientY,
        moved: drag.moved || Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6 })
    }}
    onPointerUp={e => {
      if (!drag || drag.pointer !== e.pointerId) return
      setDrag(null)
      if (!drag.moved) return
      const to = mastAt(e.clientX, e.clientY, drag.from)
      const rest = d.sites.filter(s => s !== drag.from)
      if (to) onDraft({ sites: [...rest, to] })
      else if (drag.from && !e.currentTarget.querySelector('svg')?.contains(document.elementFromPoint(e.clientX, e.clientY))) onDraft({ sites: rest })
    }}>
    <svg ref={svg} className="ch-storm-map" viewBox={`0 0 ${(p.width - 1) * u + pad * 2} ${(p.height - 1) * u + pad * 2}`} role="img" aria-label="City map">
      {Array.from({ length: p.width }, (_, x) => <line key={`x${x}`} x1={at(x)} y1={pad} x2={at(x)} y2={at(p.height - 1)} stroke="#2c3e57" />)}
      {Array.from({ length: p.height }, (_, y) => <line key={`y${y}`} x1={pad} y1={at(y)} x2={at(p.width - 1)} y2={at(y)} stroke="#2c3e57" />)}
      {shown.map(id => ring(id))}
      {over && ring(over, true)}
      {p.places.map(f => {
        const ok = cover.counts[f.id] >= f.need
        return <g key={f.id} data-testid={`place-${f.id}`} data-ok={ok || undefined}>
          <rect x={at(f.x) - 14} y={at(f.y) - 14} width={28} height={28} rx={6} fill={ok ? '#1f4a33' : '#4a1f1c'} stroke={ok ? '#5fd17a' : '#ff8a7a'} strokeWidth={2.5} />
          <text x={at(f.x)} y={at(f.y) + 6} textAnchor="middle" fontSize="17">{PLACE_ICON[f.id] ?? '📍'}</text>
          <text x={at(f.x)} y={at(f.y) + 27} textAnchor="middle" fontSize="11" fill="#e8f4f0">{f.label} {cover.counts[f.id]}/{f.need}</text>
        </g>
      })}
      {p.spots.filter(s => !s.flooded).map(s => {
        const x = at(s.x), y = at(s.y), has = shown.includes(s.id)
        return <g key={s.id} data-testid={`spot-${s.id}`} data-over={over === s.id || undefined}
          aria-label={has ? 'Radio mast with a box' : 'Empty radio mast'} className="ch-mast" onPointerDown={has ? grab(s.id) : undefined}>
          <circle cx={x} cy={y} r={14} fill="transparent" />
          {!has && <circle cx={x} cy={y} r={14} fill="none" stroke={over === s.id ? '#ffd45c' : '#8fb3c9'} strokeWidth={1.5} strokeDasharray="3 3" />}
          <ellipse cx={x} cy={y + 8} rx={8} ry={3} fill="#7d8fa3" />
          <line x1={x} y1={y + 8} x2={x} y2={y - 7} stroke="#c9d6e3" strokeWidth={2.5} strokeLinecap="round" />
          <circle cx={x} cy={y - 8} r={2.6} fill="#ffd45c" />
          {has && <text x={x} y={y + 2} textAnchor="middle" fontSize="18" data-testid={`radio-${s.id}`} style={{ cursor: done ? 'default' : 'grab' }}>📻</text>}
        </g>
      })}
    </svg>
    {!done && <section className="ch-radio-tray" data-testid="radio-tray" data-over={moving?.from && !over || undefined}>
      <strong>Radio boxes</strong>
      {Array.from({ length: left }, (_, i) => <button type="button" key={i} data-testid={`box-${i}`} aria-label="Radio box"
        data-lifted={moving && !moving.from && i === left - 1 || undefined} onPointerDown={grab(null)}>📻</button>)}
      {!left && <em>All {p.devices} boxes are on the map.</em>}
    </section>}
    <p className="ch-storm-meter">Boxes placed: {d.sites.length} of {p.devices}</p>
    {moving && <div className="ch-radio-carry" style={{ left: moving.x, top: moving.y }}>📻</div>}
  </div>
}

// ---------- 10.6
/**
 * A corner of a room seen from the front left: the floor, the back wall and the right wall. The stand stands on a
 * size × size base; each wall is as far from it as the base is wide, so no shadow is ever hidden behind the stand.
 * World units: x is the column (left to right), y the row (back to front), z the height.
 */
const ISO = { edge: 34, wall: 3.4 }
type Pt = [number, number]
export function Views({ view, onDraft }: Base) {
  const p = view.puzzle as PublicPuzzle<ViewsPuzzle>
  const d = view.draft as Drafts['views']
  const b = view.context.built!
  const done = view.context.stage === 'done'
  const lit = { top: true, front: true, side: true }
  const [take, setTake] = useState(false)
  const [flash, setFlash] = useState<{ r: number; c: number; n: number } | null>(null)
  useEffect(() => { if (!flash) return; const t = setTimeout(() => setFlash(null), 1400); return () => clearTimeout(t) }, [flash])
  const n = p.size, L = ISO.edge, cx = L * Math.cos(Math.PI / 6), sy = L / 2, pad = 14
  const ox = pad + cx * n, oy = pad + sy * (3 * n) + ISO.wall * L
  const P = (x: number, y: number, z = 0): Pt => [ox + cx * (x + y), oy + sy * (y - x) - z * L]
  const poly = (...pts: Pt[]) => pts.map(q => q.map(v => v.toFixed(1)).join(',')).join(' ')
  const W = 2 * n // the far side of the room
  const back = (x0: number, x1: number, z0: number, z1: number) => poly(P(x0, -n, z0), P(x1, -n, z0), P(x1, -n, z1), P(x0, -n, z1))
  const right = (y0: number, y1: number, z0: number, z1: number) => poly(P(W, y0, z0), P(W, y1, z0), P(W, y1, z1), P(W, y0, z1))
  const floor = (x: number, y: number) => poly(P(x, y), P(x + 1, y), P(x + 1, y + 1), P(x, y + 1))
  // The edge of a set of cells, as segments between cells that are in and cells that are out
  const outline = (on: (i: number, j: number) => boolean, ni: number, nj: number, at: (i: number, j: number) => Pt) => {
    const segs: [Pt, Pt][] = []
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
      if (!on(i, j)) continue
      if (!on(i - 1, j)) segs.push([at(i, j), at(i, j + 1)])
      if (!on(i + 1, j)) segs.push([at(i + 1, j), at(i + 1, j + 1)])
      if (!on(i, j - 1)) segs.push([at(i, j), at(i + 1, j)])
      if (!on(i, j + 1)) segs.push([at(i, j + 1), at(i + 1, j + 1)])
    }
    return segs.map(([a, c]) => `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${c[0].toFixed(1)} ${c[1].toFixed(1)}`).join('')
  }
  const inTop = (r: number, c: number) => p.target.top[r]?.[c] === 1
  const matches = { top: JSON.stringify(b.top) === JSON.stringify(p.target.top), front: JSON.stringify(b.front) === JSON.stringify(p.target.front), side: JSON.stringify(b.side) === JSON.stringify(p.target.side) }
  // Shadow cells on a wall: i is the column (back wall) or row (right wall), k the level
  const shadows = (tall: number[], want: number[], quad: (i: number, k: number) => string, key: string, hot: number | null) =>
    tall.flatMap((_, i) => Array.from({ length: p.max }, (_, k) => {
      const has = k < tall[i], should = k < want[i]
      if (!has && !should) return null
      return <polygon key={`${key}${i}${k}`} points={quad(i, k)} data-testid={`${key}-${i}-${k}`} data-state={has ? should ? 'in' : 'out' : 'empty'}
        className="ch-shadow" data-hot={hot === i || undefined} />
    }))
  const tap = (r: number, c: number) => {
    if (done) return
    const h = d.heights[r][c], next = take ? Math.max(0, h - 1) : Math.min(p.max, h + 1)
    setFlash({ r, c, n: Date.now() })
    if (next !== h) onDraft({ heights: d.heights.map((row, i) => row.map((x, j) => (i === r && j === c ? next : x))) })
  }
  // Columns from the far corner (back right) to the near corner (front left), so nearer blocks are drawn on top
  const cells = Array.from({ length: n * n }, (_, i) => ({ r: Math.floor(i / n), c: i % n })).sort((a, z) => (a.r - a.c) - (z.r - z.c))
  const minX = pad, maxX = ox + cx * (W + n) + pad, h = oy + sy * n + pad + 44
  const lamp = (q: Pt, on: boolean, label: string) => <g className="ch-lamp" data-on={on || undefined} aria-label={`${label} light${on ? ', on' : ', off'}`}>
    <text x={q[0]} y={q[1]} textAnchor="middle" fontSize="24">💡</text>
    <text x={q[0]} y={q[1] + 15} textAnchor="middle" fontSize="11" className="ch-lamp-name">{label}</text>
  </g>
  return <div className="ch-stack ch-talk ch-storm ch-shade">
    <p className="ch-tile-help">Tap a square to add a block. Fill all three yellow outlines: the floor, the back wall and the right wall.</p>
    <svg viewBox={`${minX - pad} 0 ${maxX} ${h}`} role="img" aria-label="The antenna stand in a corner of the room, with its shadows">
      <polygon points={poly(P(0, -n), P(W, -n), P(W, n), P(0, n))} className="ch-floor" />
      <polygon points={back(0, W, 0, ISO.wall)} className="ch-wall" data-lit={lit.front || undefined} />
      <polygon points={right(-n, n, 0, ISO.wall)} className="ch-wall ch-wall-side" data-lit={lit.side || undefined} />
      {Array.from({ length: n * n }, (_, i) => <polygon key={`f${i}`} points={floor(i % n, Math.floor(i / n))} className="ch-base" />)}
      <path d={outline(inTop, n, n, (r, c) => P(c, r))} className="ch-outline" />
      {lit.front && <>{shadows(b.front, p.target.front, (i, k) => back(i, i + 1, k, k + 1), 'back', flash?.c ?? null)}
        <path d={outline((i, k) => k >= 0 && k < (p.target.front[i] ?? 0), n, p.max, (i, k) => P(i, -n, k))} className="ch-outline" /></>}
      {lit.side && <>{shadows(b.side, p.target.side, (i, k) => right(i, i + 1, k, k + 1), 'side', flash?.r ?? null)}
        <path d={outline((i, k) => k >= 0 && k < (p.target.side[i] ?? 0), n, p.max, (i, k) => P(W, i, k))} className="ch-outline" /></>}
      {lit.front && matches.front && <text x={P(W - .4, -n, ISO.wall)[0]} y={P(W - .4, -n, ISO.wall)[1] + 22} className="ch-fit">✓</text>}
      {lit.side && matches.side && <text x={P(W, n - .6, ISO.wall)[0]} y={P(W, n - .6, ISO.wall)[1] + 22} className="ch-fit">✓</text>}
      {lamp(P(n / 2, n / 2, p.max + 1.1), lit.top, 'Top')}
      {lamp(P(n / 2 + .6, n + 2.2, 0), lit.front, 'Front')}
      {lamp(P(-2.2, n / 2 - .6, 0), lit.side, 'Left')}
      {cells.map(({ r, c }) => {
        const tall = d.heights[r][c], wrong = tall > 0 && !inTop(r, c)
        return <g key={`${r}${c}`} data-testid={`col-${r}${c}`} className="ch-col" data-wrong={wrong || undefined}
          role="button" aria-label={`Row ${r + 1}, column ${c + 1}: ${tall} ${tall === 1 ? 'block' : 'blocks'}`} onClick={() => tap(r, c)}>
          <polygon points={floor(c, r)} fill="transparent" />
          {Array.from({ length: tall }, (_, z) => <g key={z} className="ch-blk">
            <polygon points={poly(P(c, r, z), P(c, r + 1, z), P(c, r + 1, z + 1), P(c, r, z + 1))} className="ch-blk-l" />
            <polygon points={poly(P(c, r + 1, z), P(c + 1, r + 1, z), P(c + 1, r + 1, z + 1), P(c, r + 1, z + 1))} className="ch-blk-f" />
            <polygon points={poly(P(c, r, z + 1), P(c + 1, r, z + 1), P(c + 1, r + 1, z + 1), P(c, r + 1, z + 1))} className="ch-blk-t" />
          </g>)}
        </g>
      })}
    </svg>
    {!done && <div className="ch-shade-tools" role="group" aria-label="Tool">
      <button type="button" data-testid="tool-add" aria-pressed={!take} onClick={() => setTake(false)}>➕ Add</button>
      <button type="button" data-testid="tool-take" aria-pressed={take} onClick={() => setTake(true)}>➖ Take</button>
      <span>Blocks: {b.blocks}</span>
    </div>}
  </div>
}

// ---------- 10.7
export function Override({ view, onDraft, onEvent }: Base) {
  const p = view.puzzle as PublicPuzzle<OverridePuzzle>
  const d = view.draft as Drafts['override']
  const stage = view.context.stage
  if (stage === 'code') return <div className="ch-stack ch-talk ch-storm">
    <p className="ch-storm-code" data-testid="code-display" aria-label={p.code.label}>{(d.code + '______').slice(0, p.code.length).split('').join(' ')}</p>
    <div className="ch-storm-pad">{['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map(k => <button key={k} type="button" className="ch-talk-card" data-testid={`key-${k}`}
      onClick={() => onDraft({ ...d, code: (d.code + k).slice(0, p.code.length) })}>{k}</button>)}
      <button type="button" className="ch-talk-card" data-testid="key-back" onClick={() => onDraft({ ...d, code: d.code.slice(0, -1) })}>⌫</button></div>
  </div>
  // Right after the code: the plan is paused; the rules wait until Next
  if ((d.at ?? 0) < 0) return <div className="ch-stack ch-talk ch-storm">
    <div className="ch-step-done ch-authorized" role="status"><p>🔓 AUTHORIZED</p><small>NAVIGATOR's plan is paused. Next, check its rules.</small>
      <button type="button" className="ch-fc-next" data-testid="rules-start" onClick={() => onEvent(`p.${p.id}.next`)}>Next ⏩</button></div>
  </div>
  const tests = view.context.tests ?? []
  const done = stage === 'done'
  // One rule at a time: the engine keeps which rule is shown (draft `at`) and moves on after a pass
  const at = Math.max(0, Math.min(d.at ?? 0, p.rules.length - 1))
  const r = done ? null : p.rules[at]
  const passedIds = new Set(p.rules.filter(x => {
    const t = tests.find(y => y.id === p.tests.find(z => z.rule === x.id)?.id)
    return t?.ok && d.ran?.[x.id] === d.settings[x.id]
  }).map(x => x.id))
  const progress = <ol className="ch-rule-dots" aria-label={done ? 'All rules passed' : `Rule ${at + 1} of ${p.rules.length}`}>
    {p.rules.map((x, i) => <li key={x.id} data-ok={passedIds.has(x.id) || undefined} data-now={!done && i === at || undefined} />)}
    {!done && <span>Rule {at + 1} of {p.rules.length}</span>}</ol>
  if (!r) return <div className="ch-stack ch-talk ch-storm ch-rules">{progress}</div>
  const now = d.settings[r.id]
  const test = p.tests.find(x => x.rule === r.id)!
  const result = d.ran?.[r.id] === now ? tests.find(x => x.id === test.id) : undefined
  return <div className="ch-stack ch-talk ch-storm ch-rules">
    {progress}
    <section key={r.id} className="ch-rule" aria-label={r.label}>
      <h3>{r.label}</h3>
      <p className="ch-rule-about">{r.about}</p>
      {!result?.ok && <p className="ch-rule-ask">👉 Which setting do you think is right? Tap it, then tap <b>Test this rule</b>.</p>}
      <div className="ch-rule-opts" role="radiogroup" aria-label={r.label}>{r.options.map(o => {
        // The badge says whose setting it is: NAVIGATOR's own, or the player's change
        const tag = o.id === r.start ? '🤖 NAVIGATOR' : now === o.id ? '✋ YOUR CHANGE' : ''
        return <button key={o.id} type="button" role="radio" className="ch-rule-opt" data-testid={`rule-${r.id}-${o.id}`}
          aria-checked={now === o.id} aria-pressed={now === o.id} data-tag={tag ? (o.id === r.start ? 'navigator' : 'mine') : undefined}
          disabled={Boolean(result?.ok)} onClick={() => onDraft({ ...d, settings: { ...d.settings, [r.id]: o.id } })}>
          {tag && <small className="ch-rule-tag">{tag}</small>}{o.label}</button>
      })}</div>
      {/* The test is only shown once this rule has been tested */}
      {d.ran?.[r.id] !== undefined && <p className="ch-rule-case">🧪 <b>Test:</b> {test.label}</p>}
      {result && <p className="ch-rule-test" data-testid={`test-${test.id}`} data-ok={result.ok}><b>{result.ok ? '✓ Passed.' : '✗ Failed.'}</b> {result.text}</p>}
      {d.ran?.[r.id] !== undefined && !result && <p className="ch-rule-test">You picked a new setting. Tap <b>Test this rule</b> again.</p>}
    </section>
  </div>
}

// ---------- 10.8
const ROUND_ICON: Record<string, string> = { r1: '🌩️', r2: '⛺', r3: '📡', r4: '🛰️', r5: '🧊', r6: '🚑' }
const BOARD_ICON: Record<string, string> = { 'Spare power': '🔋', 'Radio boxes': '📻', Satellites: '🛰️', 'Compass shield': '🛡️',
  'Spare antenna stand': '🏗️', 'Extra jobs done': '🧰', NAVIGATOR: '🤖' }
const SAFE_NOW = [['🏥', 'Hospital'], ['⛺', 'Harbor Field'], ['🏠', 'Shelters'], ['🚑', 'Ambulances'], ['📡', 'Radios'], ['🏙️', 'Cities']]
export function Crisis({ view, onDraft, onEvent }: Base) {
  const p = view.puzzle as PublicPuzzle<CrisisPuzzle>
  const d = view.draft as Drafts['crisis']
  const stage = view.context.stage
  const c = view.context.crisis!
  // 05:00: the wind drops, still grey; the player moves on to the morning
  if (stage === 'debrief' && !d.dawn) return <div className="ch-stack ch-talk ch-storm ch-night ch-five" data-testid="five">
    <div className="ch-night-rain" aria-hidden="true" />
    <header className="ch-night-top"><b className="ch-night-clock">05:00</b>
      <ol className="ch-night-hours" aria-label="The night">{['18', '20', '22', '00', '02', '04', '06'].map((h, i) =>
        <li key={h} data-past={i < 6 || undefined}>{h}</li>)}</ol></header>
    <section className="ch-alert ch-alert-wait" aria-label="05:00">
      <p className="ch-alert-tag"><span aria-hidden="true">🌬️</span> 05:00 · THE WIND IS DROPPING</p>
      <h3><span aria-hidden="true">🌧️</span>Almost morning</h3>
      <p className="ch-alert-about">The rain is getting softer. Everyone is still inside, waiting for the storm to pass.</p>
    </section>
    {!view.listening && <button type="button" className="ch-night-next" data-testid="wait-morning" onClick={() => onEvent(`p.${p.id}.dawn`)}>☀️ Wait for morning ⏩</button>}
  </div>
  // 06:00: the sky lightens and every place reports in while NOVA talks; then her question and the answer box
  if (stage === 'debrief' || stage === 'done') return <div className="ch-stack ch-talk ch-storm ch-dawn" data-testid="dawn">
    <div className="ch-dawn-sky" aria-hidden="true"><span className="ch-dawn-sun">☀️</span></div>
    <p className="ch-dawn-head"><b>06:00</b> The storm is over</p>
    <ul className="ch-dawn-safe" aria-label="Everyone is safe">{SAFE_NOW.map(([icon, name], i) =>
      <li key={name} style={{ animationDelay: `${1.2 + i * .7}s` }}><span aria-hidden="true">{icon}</span>{name}<b>✓ Safe</b></li>)}</ul>
    {!view.listening && <>
      <article className="ch-talk-offer"><p><b>NOVA:</b> {p.question}</p></article>
      <label className="ch-storm-answer">Your answer (you can also just say it out loud)
        <textarea data-testid="answer" value={d.answer} disabled={stage === 'done'} rows={4} onChange={e => onDraft({ ...d, answer: e.target.value })} /></label>
    </>}
  </div>
  const r = c.round
  const problems = c.board.find(x => x.label === 'Problems')
  return <div className="ch-stack ch-talk ch-storm ch-night" data-hour={c.index} data-alarm={c.open.length > 0 || (r && !c.picked) || undefined}>
    <div className="ch-night-rain" aria-hidden="true" />
    <header className="ch-night-top">
      <b className="ch-night-clock">{r?.time ?? '17:00'}</b>
      <ol className="ch-night-hours" aria-label="The night">{['18', '20', '22', '00', '02', '04', '06'].map((h, i) =>
        <li key={h} data-past={i < c.index || (i === c.index && Boolean(c.picked)) || undefined} data-now={i === c.index || undefined}>{h}</li>)}</ol>
    </header>
    {r ? <section className="ch-alert" aria-label={`${r.time} ${r.title}`} data-picked={c.picked ? true : undefined} key={r.id}>
      <p className="ch-alert-tag"><span aria-hidden="true">⚠</span> EMERGENCY · {r.time}</p>
      <h3><span aria-hidden="true">{ROUND_ICON[r.id] ?? '⚠️'}</span>{r.title}</h3>
      <p className="ch-alert-about">{r.about}</p>
      <div className="ch-alert-opts">{r.options.map(o => <button key={o.id} type="button" data-testid={`opt-${o.id}`}
        aria-pressed={c.picked === o.id} disabled={Boolean(c.picked)} onClick={() => onEvent(`p.${p.id}.pick:${o.id}`)}>{o.label}</button>)}</div>
      {!c.picked && <button type="button" className="ch-alert-ask" data-testid="ask-nova" onClick={() => onEvent(`p.${p.id}.ask`)}>🤖 Ask NOVA first</button>}
    </section> : <section className="ch-alert ch-alert-wait" aria-label="Before the storm">
      <p className="ch-alert-tag"><span aria-hidden="true">⛈️</span> STORM WARNING</p>
      <h3>The storm arrives at 18:00</h3>
      <p className="ch-alert-about">Six emergencies are coming tonight, one every two hours. Everything we prepared today is on the Crisis board below.</p>
    </section>}
    {c.open.length > 0 && <section className="ch-night-problems" aria-label="Still wrong">
      <h3>⚠ Still wrong: {problems?.value}</h3>
      <div>{c.open.map(k => <button key={k} type="button" data-testid={`fix-${k}`} onClick={() => onEvent(`p.${p.id}.fix:${k}`)}>🔧 {p.fixes[k]}</button>)}</div>
    </section>}
    {!c.last && (!r || c.picked) && <button type="button" className="ch-night-next" data-testid="next-round" onClick={() => onEvent(`p.${p.id}.next`)}>
      {r ? 'Next emergency ⏩' : '⛈️ Start the night'}</button>}
    {c.last && c.picked && !c.open.length && <p className="ch-night-end">Last emergency done. Hold on until morning: press End the night.</p>}
    <section className="ch-night-board" aria-label="Crisis board" data-testid="crisis-board">
      <h3>Crisis board</h3>
      <ul>{c.board.filter(x => x.label !== 'Problems').map(x => <li key={x.label}><span aria-hidden="true">{BOARD_ICON[x.label] ?? '•'}</span>
        <b>{x.label}</b><small>{x.value}</small></li>)}</ul>
      <p data-bad={c.open.length > 0 || undefined}>Problems: {problems?.value}</p>
    </section>
  </div>
}
