/**
 * Chapter 10 puzzle widgets (the solar storm). They draw what the engine says (context and draft) and send the
 * player's moves back as drafts or events; every rule and result comes from src/engine/storm.ts.
 */
import type {
  CoveragePuzzle, CrisisPuzzle, ForecastPuzzle, OverridePuzzle, PowerGridPuzzle, SchedulePuzzle, TilingPuzzle, ViewsPuzzle,
} from '../contracts/chapter'
import type { Drafts, PublicPuzzle, PuzzleWidgetProps } from '../contracts/view'
import { useState } from 'react'
import { pieceSquares, turnShape } from '../engine/storm'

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
const COINS = { none: 'Free', small: '🪙', big: '🪙🪙🪙' }

export function Forecast({ view, onDraft }: Base) {
  const p = view.puzzle as PublicPuzzle<ForecastPuzzle>
  const d = view.draft as Drafts['forecast']
  const stage = view.context.stage
  if (stage === 'sort') {
    const sorting = view.context.sorting ?? { current: null, right: [], tried: null }
    const card = p.cards.find(c => c.id === sorting.current)
    return <div className="ch-stack ch-talk ch-storm ch-fc">
      <ol className="ch-fc-dots" aria-label={`${sorting.right.length} of ${p.cards.length} cards sorted`}>
        {p.cards.map(c => <li key={c.id} data-state={sorting.right.includes(c.id) ? 'done' : c.id === sorting.current ? 'now' : undefined} />)}
      </ol>
      {card
        ? <article key={card.id} className="ch-fc-card" data-testid={`card-${card.id}`} data-tried={sorting.tried || undefined}>
          <p className="ch-fc-from"><span aria-hidden="true">{sourceIcon(card.source)}</span>{card.source} says:</p>
          <p className="ch-fc-text">“{card.text}”</p>
          <p className="ch-fc-ask">Which box does it go in?</p>
        </article>
        : <article className="ch-fc-card ch-fc-all"><p className="ch-fc-text">All six cards are sorted. Tap Continue.</p></article>}
      <div className="ch-fc-bins">
        {p.buckets.map(b => <button key={b.id} type="button" className="ch-fc-bin" data-bin={b.id} disabled={!card}
          data-testid={card ? `sort-${card.id}-${b.id}` : `bin-${b.id}`} data-tried={sorting.tried === b.id || undefined}
          onClick={() => card && onDraft({ ...d, sort: { ...d.sort, [card.id]: b.id } })}>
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
  const done = stage === 'done'
  return <div className="ch-stack ch-talk ch-storm ch-fc">
    {f && <section className="ch-fc-checks" aria-label="Strong-storm checklist">
      <h3>⚡ If the storm is strong, are we ready?</h3>
      <ul>{f.checks.map(c => <li key={c.id} data-ok={c.ok}><span aria-hidden="true">{c.ok ? '✓' : '✗'}</span>{c.text}</li>)}</ul>
    </section>}
    <div className="ch-fc-acts">{p.actions.map(a => <button key={a.id} type="button" className="ch-talk-card ch-fc-act" data-testid={`act-${a.id}`}
      aria-pressed={d.picks.includes(a.id)} disabled={done} onClick={() => onDraft({ ...d, picks: toggle(d.picks, a.id) })}>
      <span className="ch-fc-tick" aria-hidden="true">{d.picks.includes(a.id) ? '✓' : ''}</span>
      <b>{a.label}</b>
      <span className="ch-fc-tags">
        <span data-cost={a.cost}>Cost: {COINS[a.cost]}</span>
        <span data-undo={a.undo}>{a.undo ? '↩ Can undo' : '⛔ Can’t undo'}</span>
      </span>
    </button>)}</div>
    {f && <section className="ch-storm-board ch-fc-both" aria-label="NOVA's table">
      <div><h3>🌤️ If the storm is weak</h3><ul>{f.weak.length ? f.weak.map((x, i) => <li key={i}>{x}</li>) : <li>Nothing picked yet.</li>}</ul></div>
      <div><h3>⛈️ If the storm is strong</h3><ul>{f.strong.length ? f.strong.map((x, i) => <li key={i}>{x}</li>) : <li>Nothing picked yet.</li>}</ul></div>
    </section>}
  </div>
}

// ---------- 10.2
export function PowerGrid({ view, onDraft }: Base) {
  const p = view.puzzle as PublicPuzzle<PowerGridPuzzle>
  const d = view.draft as Drafts['power-grid']
  const stage = view.context.stage
  const grid = view.context.grid
  const name = (id: string) => p.places.find(x => x.id === id)?.label ?? id
  return <div className="ch-stack ch-talk ch-storm">
    <section className="ch-storm-board" aria-label="NAVIGATOR's plan">
      <h3>NAVIGATOR's plan (list from {p.planDate})</h3>
      <ul>{p.plan.map(id => <li key={id}>{name(id)}</li>)}</ul>
    </section>
    {stage === 'spot' ? <section className="ch-talk-group" aria-label="New list">
      <h3>New list ({p.listDate}): which places did the plan miss?</h3>
      <div className="ch-storm-choices">{p.places.map(x => <button key={x.id} type="button" className="ch-talk-card" data-testid={`missed-${x.id}`}
        aria-pressed={d.missed.includes(x.id)} onClick={() => onDraft({ ...d, missed: toggle(d.missed, x.id) })}>
        {x.label}<small>{x.units} unit{x.units > 1 ? 's' : ''}{x.needs ? ` · needs ${name(x.needs)}` : ''}</small></button>)}</div>
    </section> : <section className="ch-talk-group" aria-label="Emergency power">
      <p className="ch-storm-rule">{p.rule}</p>
      {grid && <p className="ch-storm-meter" data-testid="grid-meter">Used {grid.used} of {p.total} · Spare {grid.spare}</p>}
      <div className="ch-storm-choices">{p.places.map(x => <button key={x.id} type="button" className="ch-talk-card" data-testid={`on-${x.id}`}
        aria-pressed={d.on.includes(x.id)} disabled={stage === 'done'} data-warn={grid?.unmet.includes(x.id) || undefined}
        onClick={() => onDraft({ ...d, on: toggle(d.on, x.id) })}>
        {d.on.includes(x.id) ? '⚡ ' : ''}{x.label}<small>{x.units} unit{x.units > 1 ? 's' : ''}{x.needs ? ` · needs ${name(x.needs)}` : ''}{grid?.unmet.includes(x.id) ? ' · ⚠ needs power there' : ''}</small></button>)}</div>
    </section>}
  </div>
}

// ---------- 10.3
function Shape({ cells, turn }: { cells: [number, number][]; turn: number }) {
  const shape = turnShape(cells, turn)
  const rows = Math.max(...shape.map(x => x[0])) + 1, cols = Math.max(...shape.map(x => x[1])) + 1
  return <svg width={cols * 14} height={rows * 14} aria-hidden="true">
    {shape.map(([r, c], i) => <rect key={i} x={c * 14 + 1} y={r * 14 + 1} width={12} height={12} rx={2} fill={i === 0 ? '#a67c00' : '#6b8aa6'} />)}
    <circle cx={shape[0][1] * 14 + 7} cy={shape[0][0] * 14 + 7} r={3} fill="#fff" />
  </svg>
}
export function Tiling({ view, onDraft }: Base) {
  const p = view.puzzle as PublicPuzzle<TilingPuzzle>
  const d = view.draft as Drafts['tiling']
  const tiles = view.context.tiles!
  const done = view.context.stage === 'done'
  const [target, setTarget] = useState<[number, number] | null>(null)
  const pick = p.pieces.find(x => x.id === d.pick)
  const fixed = (id: string) => Boolean(p.given?.[id])
  const footprint = (r: number, c: number) => pick
    ? pieceSquares(pick.cells, { r, c, turn: d.turns[pick.id] }) : []
  const blocked = (r: number, c: number) => footprint(r, c).some(([y, x]) =>
    y < 0 || x < 0 || y >= p.size || x >= p.size ||
    (y === p.vent[0] && x === p.vent[1]) || tiles.cells[`${y}${x}`]?.some(fixed))
  const ghost = target ? footprint(...target) : []
  const invalid = target && blocked(...target)
  const tap = (r: number, c: number) => {
    setTarget(null)
    const on = tiles.cells[`${r}${c}`]
    if (!d.pick && on?.length) return onDraft({ ...d, placed: { ...d.placed, [on[0]]: null }, pick: on[0] })
    if (d.pick) onDraft({ ...d, placed: { ...d.placed, [d.pick]: { r, c, turn: d.turns[d.pick] } }, pick: null })
  }
  return <div className="ch-stack ch-talk ch-storm">
    <div className="ch-storm-tiles" role="group" aria-label="Control box"
      onPointerLeave={() => setTarget(null)} onPointerCancel={() => setTarget(null)}>
      {Array.from({ length: p.size }, (_, r) => Array.from({ length: p.size }, (_, c) => {
        const vent = r === p.vent[0] && c === p.vent[1]
        const on = tiles.cells[`${r}${c}`] ?? []
        const bolted = on.some(fixed)
        const unavailable = vent || bolted || blocked(r, c)
        const preview = ghost.findIndex(([y, x]) => y === r && x === c)
        const label = vent ? 'Vent' : on.map(id => p.pieces.find(x => x.id === id)?.label).join('')
        const aim = () => { if (pick) setTarget([r, c]) }
        return <button key={`${r}${c}`} type="button" data-testid={`cell-${r}${c}`} disabled={done}
          aria-label={`Row ${r + 1}, column ${c + 1} ${label}${bolted ? ', fixed' : ''}`}
          aria-disabled={unavailable} data-piece={on[0]} data-bad={tiles.overlap.includes(`${r}${c}`) || undefined}
          data-vent={vent || undefined} data-fixed={bolted || undefined}
          data-blocked={pick && unavailable && !vent && !bolted || undefined}
          data-preview={preview < 0 ? undefined : invalid ? 'invalid' : preview === 0 ? 'gold' : 'plate'}
          onPointerEnter={aim} onPointerDown={aim} onFocus={aim} onBlur={() => setTarget(null)}
          onClick={() => { if (!unavailable) tap(r, c) }}>{label}</button>
      }))}
    </div>
    <p className="ch-storm-meter">Open squares: {tiles.open}</p>
    {!done && <section className="ch-talk-group" aria-label="Plates">
      <div className="ch-storm-choices">{p.pieces.map(x => <button key={x.id} type="button" className="ch-talk-card ch-storm-piece" data-testid={`piece-${x.id}`}
        disabled={fixed(x.id)} aria-pressed={d.pick === x.id} data-placed={Boolean(d.placed[x.id]) || undefined}
        onClick={() => onDraft({ ...d, pick: d.pick === x.id ? null : x.id })}><Shape cells={x.cells} turn={d.turns[x.id]} />
        <span>{x.label}{fixed(x.id) && <small>Placed by NOVA</small>}</span></button>)}</div>
      <button type="button" className="ch-talk-card" data-testid="turn-piece" disabled={!d.pick}
        onClick={() => d.pick && onDraft({ ...d, turns: { ...d.turns, [d.pick]: d.turns[d.pick] + 1 } })}>Turn ↻</button>
    </section>}
  </div>
}

// ---------- 10.4
export function Schedule({ view, onDraft }: Base) {
  const p = view.puzzle as PublicPuzzle<SchedulePuzzle>
  const d = view.draft as Drafts['schedule']
  const jobs = view.context.jobs ?? {}
  const done = view.context.stage === 'done'
  const hours = Array.from({ length: p.to - p.from }, (_, i) => p.from + i)
  const at = (crew: string, h: number) => p.tasks.find(t => t.crew === crew && d.starts[t.id] != null && d.starts[t.id]! <= h && h < d.starts[t.id]! + t.hours)
  const tap = (crew: string, h: number) => {
    const t = at(crew, h)
    const pick = d.pick && p.tasks.find(x => x.id === d.pick)
    if (pick && pick.crew === crew) return onDraft({ ...d, starts: { ...d.starts, [pick.id]: h }, pick: null })
    if (t) onDraft({ ...d, starts: { ...d.starts, [t.id]: null }, pick: t.id })
  }
  const problem = { clash: 'Two jobs at once', order: 'Starts too early', late: 'Too late' }
  return <div className="ch-stack ch-talk ch-storm">
    {p.crews.map(crew => <section key={crew.id} className="ch-storm-lane" aria-label={crew.label}>
      <h3>{crew.label}</h3>
      <div className="ch-storm-hours">{hours.map(h => {
        const t = at(crew.id, h)
        return <button key={h} type="button" data-testid={`slot-${crew.id}-${h}`} disabled={done} data-job={t?.id} data-bad={(t && jobs[t.id]) || undefined}
          onClick={() => tap(crew.id, h)}><small>{h}:00</small>{t && d.starts[t.id] === h ? t.label : t ? '…' : ''}</button>
      })}</div>
    </section>)}
    {!done && <section className="ch-talk-group" aria-label="Jobs">
      <div className="ch-storm-choices">{p.tasks.map(t => <button key={t.id} type="button" className="ch-talk-card" data-testid={`job-${t.id}`}
        aria-pressed={d.pick === t.id} onClick={() => onDraft({ ...d, pick: d.pick === t.id ? null : t.id })}>
        {t.new ? 'NEW · ' : ''}{t.label}
        <small>{p.crews.find(c => c.id === t.crew)?.label} · {t.hours} h · by {t.by}:00{t.after ? ` · after "${p.tasks.find(x => x.id === t.after)?.label}"` : ''} · {t.must ? 'Must do' : 'Extra'}
          {d.starts[t.id] != null ? ` · ${d.starts[t.id]}:00` : ' · not placed'}{jobs[t.id] ? ` · ⚠ ${problem[jobs[t.id]!]}` : ''}</small></button>)}</div>
      {d.pick && d.starts[d.pick] != null && <button type="button" className="ch-talk-card" data-testid="job-off"
        onClick={() => onDraft({ ...d, starts: { ...d.starts, [d.pick!]: null }, pick: null })}>Take it off the plan</button>}
    </section>}
  </div>
}

// ---------- 10.5
export function Coverage({ view, onDraft }: Base) {
  const p = view.puzzle as PublicPuzzle<CoveragePuzzle>
  const d = view.draft as Drafts['coverage']
  const cover = view.context.cover!
  const done = view.context.stage === 'done'
  const u = 34, pad = 18
  return <div className="ch-stack ch-talk ch-storm">
    <svg className="ch-storm-map" viewBox={`0 0 ${(p.width - 1) * u + pad * 2} ${(p.height - 1) * u + pad * 2}`} role="img" aria-label="City map">
      {Array.from({ length: p.width }, (_, x) => <line key={`x${x}`} x1={pad + x * u} y1={pad} x2={pad + x * u} y2={pad + (p.height - 1) * u} stroke="#2c3e57" />)}
      {Array.from({ length: p.height }, (_, y) => <line key={`y${y}`} x1={pad} y1={pad + y * u} x2={pad + (p.width - 1) * u} y2={pad + y * u} stroke="#2c3e57" />)}
      {p.spots.filter(s => d.sites.includes(s.id)).map(s => <circle key={`c${s.id}`} cx={pad + s.x * u} cy={pad + s.y * u} r={p.radius * u} fill="rgba(110,200,180,.15)" stroke="#6ec8b4" />)}
      {p.places.map(f => <g key={f.id} data-testid={`place-${f.id}`}>
        <rect x={pad + f.x * u - 11} y={pad + f.y * u - 11} width={22} height={22} rx={4} fill={cover.counts[f.id] >= f.need ? '#3f9b55' : '#b3261e'} />
        <text x={pad + f.x * u} y={pad + f.y * u + 26} textAnchor="middle" fontSize="11" fill="#e8f4f0">{f.label} {cover.counts[f.id]}/{f.need}</text>
      </g>)}
      {p.spots.map(s => <g key={s.id} data-testid={`spot-${s.id}`} role="button" aria-pressed={d.sites.includes(s.id)} aria-label={`Spot ${s.id}${s.flooded ? ', flooded' : ''}`}
        onClick={() => !s.flooded && !done && onDraft({ sites: toggle(d.sites, s.id) })} style={{ cursor: s.flooded ? 'default' : 'pointer' }}>
        <circle cx={pad + s.x * u} cy={pad + s.y * u} r={10} fill={d.sites.includes(s.id) ? '#ffd45c' : '#fffaf0'} stroke="#a67c00" strokeWidth={2} />
        <text x={pad + s.x * u} y={pad + s.y * u + 4} textAnchor="middle" fontSize="11" fill="#2a2118">{s.flooded ? '✕' : s.id}</text>
      </g>)}
    </svg>
    <p className="ch-storm-meter">Boxes placed: {d.sites.length} of {p.devices}</p>
  </div>
}

// ---------- 10.6
function View({ title, cells, testid }: { title: string; cells: number[][]; testid: string }) {
  return <figure className="ch-storm-view" data-testid={testid}><figcaption>{title}</figcaption>
    <div style={{ gridTemplateColumns: `repeat(${cells[0].length}, 1fr)` }}>{cells.flat().map((x, i) => <span key={i} data-on={x > 0 || undefined} />)}</div></figure>
}
/** A front or side view as a picture: column i is `tall[i]` blocks high, drawn from the bottom. */
const tallToRows = (tall: number[], max: number) => Array.from({ length: max }, (_, r) => tall.map(h => (h >= max - r ? 1 : 0)))
export function Views({ view, onDraft }: Base) {
  const p = view.puzzle as PublicPuzzle<ViewsPuzzle>
  const d = view.draft as Drafts['views']
  const b = view.context.built!
  const done = view.context.stage === 'done'
  const set = (r: number, c: number, h: number) => onDraft({ heights: d.heights.map((row, i) => row.map((x, j) => (i === r && j === c ? h : x))) })
  const same = (a: unknown, b2: unknown) => JSON.stringify(a) === JSON.stringify(b2)
  return <div className="ch-stack ch-talk ch-storm">
    <div className="ch-storm-views">
      <div><h3>Blueprint</h3><View title="Front" cells={tallToRows(p.target.front, p.max)} testid="target-front" /><View title="Side" cells={tallToRows(p.target.side, p.max)} testid="target-side" /><View title="Top" cells={p.target.top} testid="target-top" /></div>
      <div><h3>Your build</h3>
        <View title={`Front ${same(b.front, p.target.front) ? '✓' : '✗'}`} cells={tallToRows(b.front, p.max)} testid="built-front" />
        <View title={`Side ${same(b.side, p.target.side) ? '✓' : '✗'}`} cells={tallToRows(b.side, p.max)} testid="built-side" />
        <View title={`Top ${same(b.top, p.target.top) ? '✓' : '✗'}`} cells={b.top} testid="built-top" /></div>
    </div>
    <p className="ch-storm-rule">The base, seen from the top (back row first). Blocks: {b.blocks}</p>
    <div className="ch-storm-base" style={{ gridTemplateColumns: `repeat(${p.size}, 1fr)` }}>
      {d.heights.map((row, r) => row.map((h, c) => <div key={`${r}${c}`} data-testid={`base-${r}${c}`}>
        <button type="button" data-testid={`down-${r}${c}`} disabled={done || h === 0} onClick={() => set(r, c, h - 1)}>−</button>
        <b>{h}</b>
        <button type="button" data-testid={`up-${r}${c}`} disabled={done || h === p.max} onClick={() => set(r, c, h + 1)}>+</button>
      </div>))}
    </div>
  </div>
}

// ---------- 10.7
export function Override({ view, onDraft }: Base) {
  const p = view.puzzle as PublicPuzzle<OverridePuzzle>
  const d = view.draft as Drafts['override']
  const stage = view.context.stage
  if (stage === 'code') return <div className="ch-stack ch-talk ch-storm">
    <p className="ch-storm-code" data-testid="code-display" aria-label={p.code.label}>{(d.code + '______').slice(0, p.code.length).split('').join(' ')}</p>
    <div className="ch-storm-pad">{['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map(k => <button key={k} type="button" className="ch-talk-card" data-testid={`key-${k}`}
      onClick={() => onDraft({ ...d, code: (d.code + k).slice(0, p.code.length) })}>{k}</button>)}
      <button type="button" className="ch-talk-card" data-testid="key-back" onClick={() => onDraft({ ...d, code: d.code.slice(0, -1) })}>⌫</button></div>
  </div>
  const tests = view.context.tests
  const done = stage === 'done'
  return <div className="ch-stack ch-talk ch-storm">
    {p.rules.map(r => <section key={r.id} className="ch-talk-group" aria-label={r.label}>
      <h3>{r.label}</h3>
      <div className="ch-storm-choices">{r.options.map(o => <button key={o.id} type="button" className="ch-talk-card" data-testid={`rule-${r.id}-${o.id}`}
        aria-pressed={d.settings[r.id] === o.id} disabled={done} onClick={() => onDraft({ ...d, settings: { ...d.settings, [r.id]: o.id } })}>{o.label}</button>)}</div>
    </section>)}
    {tests && <section className="ch-storm-board" aria-label="Test run" data-testid="tests">
      <h3>Test run</h3>
      <ul>{tests.map(t => <li key={t.id} data-ok={t.ok} data-testid={`test-${t.id}`}><b>{t.ok ? '✓' : '✗'} {t.label}</b><br />{t.text}</li>)}</ul>
    </section>}
  </div>
}

// ---------- 10.8
export function Crisis({ view, onDraft, onEvent }: Base) {
  const p = view.puzzle as PublicPuzzle<CrisisPuzzle>
  const d = view.draft as Drafts['crisis']
  const stage = view.context.stage
  const c = view.context.crisis!
  const board = <section className="ch-storm-board" aria-label="Crisis board" data-testid="crisis-board">
    <h3>Crisis board</h3>
    <dl>{c.board.map(x => <div key={x.label}><dt>{x.label}</dt><dd>{x.value}</dd></div>)}</dl>
  </section>
  if (stage === 'debrief' || stage === 'done') return <div className="ch-stack ch-talk ch-storm">
    <article className="ch-talk-offer"><p><b>NOVA:</b> {p.question}</p></article>
    <label className="ch-storm-answer">Your answer (you can also just say it out loud)
      <textarea data-testid="answer" value={d.answer} disabled={stage === 'done'} rows={4} onChange={e => onDraft({ ...d, answer: e.target.value })} /></label>
  </div>
  return <div className="ch-stack ch-talk ch-storm">
    {board}
    {c.round ? <section className="ch-talk-group" aria-label={`${c.round.time} ${c.round.title}`}>
      <h3>{c.round.time} · {c.round.title} <small>(round {c.index + 1} of {c.total})</small></h3>
      <div className="ch-storm-choices">{c.round.options.map(o => <button key={o.id} type="button" className="ch-talk-card" data-testid={`opt-${o.id}`}
        aria-pressed={c.picked === o.id} disabled={Boolean(c.picked)} onClick={() => onEvent(`p.${p.id}.pick:${o.id}`)}>{o.label}</button>)}</div>
      {!c.picked && <button type="button" className="ch-talk-card" data-testid="ask-nova" onClick={() => onEvent(`p.${p.id}.ask`)}>Ask NOVA</button>}
    </section> : null}
    {c.open.length > 0 && <section className="ch-talk-group" aria-label="Fix">
      <h3>Fix a problem</h3>
      <div className="ch-storm-choices">{c.open.map(k => <button key={k} type="button" className="ch-talk-card" data-testid={`fix-${k}`} onClick={() => onEvent(`p.${p.id}.fix:${k}`)}>{p.fixes[k]}</button>)}</div>
    </section>}
    {!c.last && (!c.round || c.picked) && <button type="button" className="ch-talk-card ch-storm-next" data-testid="next-round" onClick={() => onEvent(`p.${p.id}.next`)}>
      {c.round ? 'Next round' : 'Start the night'}</button>}
  </div>
}
