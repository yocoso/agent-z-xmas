/**
 * Chapter 5 puzzle widgets: the arch (5.1: have you been there yet? then put the right sea name on each side of
 * the probe map) and steering the probe with chargers (5.2). They draw what the engine says (stage, power left,
 * reachable stops) and send drafts back; no answer checking here.
 */
import { useState } from 'react'
import type { FieldCheckPuzzle, RoutePuzzle } from '../contracts/chapter'
import type { Drafts, PublicPuzzle, PuzzleWidgetProps } from '../contracts/view'
import { useDrop } from './ArchiveWidgets'
import { Avatar } from './Avatar'
import archPanorama from '../assets/ch05/panorama.webp'

type Base = Omit<PuzzleWidgetProps, 'view'> & { view: PuzzleWidgetProps['view'] }

// ---------- 5.1 field check ----------

export function FieldCheck({ view, onDraft }: Base) {
  const puzzle = view.puzzle as PublicPuzzle<FieldCheckPuzzle>
  const draft = view.draft as Drafts['field-check']
  const { stage } = view.context
  const [held, setHeld] = useState<string | null>(null)
  const place = (label: string, area: string) => {
    const labels = { ...draft.labels }
    for (const k of Object.keys(labels)) if (labels[k] === label) labels[k] = null
    labels[area] = label
    onDraft({ ...draft, labels })
    setHeld(null)
  }
  const drop = useDrop<string>(place)

  if (stage === 'visit') return <div className="ch-stack ch-fc">
    <article className="ch-fc-visit" aria-label="Question">
      <h3><Avatar speaker="NOVA" /> {puzzle.visit.question}</h3>
      <div className="ch-fc-visit-options" role="group">
        {puzzle.visit.options.map(o => <button key={o.id} type="button" data-testid={`visit-${o.id}`} className="ch-fc-visit-option"
          onClick={() => onDraft({ ...draft, visit: o.id })}>{o.label}</button>)}
      </div>
    </article>
  </div>

  // label: the probe map, with the two seas still blank
  const labelText = (id: string | null) => puzzle.labels.find(l => l.id === id)?.text
  const placed = new Set(Object.values(draft.labels).filter(Boolean))
  const tapArea = (area: string) => {
    if (held) return place(held, area)
    if (draft.labels[area]) onDraft({ ...draft, labels: { ...draft.labels, [area]: null } })
  }
  return <div className="ch-stack ch-fc">
    <article className="ch-fc-facts" aria-label="Facts from HQ">
      <h3>Facts from HQ</h3>
      <ul>{puzzle.facts.map(f => <li key={f}>{f}</li>)}</ul>
    </article>
    <figure className="ch-fc-photo">
      <div className="ch-fc-panorama">
        <img src={archPanorama} alt="The arch seen from the boat: big waves on the left, calm water on the right" width={1800} height={600} />
        <span className="ch-fc-compass" aria-hidden="true"><b>N</b><span>W ↑ E</span></span>
      </div>
      <figcaption>The arch from the boat</figcaption>
    </figure>
    <p className="ch-ev-help">Drag the right sea name onto each side of the probe map (or tap a name, then a sea). Tap a filled sea to empty it.</p>
    <div className="ch-fc-map">
      <svg viewBox="0 0 600 340" aria-hidden="true">
        {/* North is up: Baja California comes down from the top and ends at the arch */}
        <rect width="600" height="340" fill="#123a4a" />
        <path d="M170 0 C190 70 230 150 268 215 Q290 250 300 256 Q310 250 332 215 C370 150 410 70 430 0 Z" fill="#6b5a3e" stroke="#c8a776" strokeWidth="3" />
        <text x="300" y="58" fill="#f1d9a6" fontSize="17" textAnchor="middle" fontWeight="700">Baja California</text>
        <path d="M285 298 L289 276 Q300 260 311 276 L315 298 L307 298 L305 283 Q300 275 295 283 L293 298 Z" fill="#e2c48f" stroke="#f1d9a6" strokeWidth="1.5" />
        <text x="300" y="326" fill="#f1d9a6" fontSize="16" textAnchor="middle" fontWeight="700">The arch</text>
        <g transform="translate(548 56)">
          <circle r="34" fill="#16302f" stroke="#7da29b" strokeWidth="2" />
          <path d="M0 -26 L6 0 L0 26 L-6 0 Z" fill="#e0584f" />
          <text y="-38" fill="#cfe3dc" fontSize="14" textAnchor="middle" fontWeight="700">N</text>
          <text x="-44" y="5" fill="#cfe3dc" fontSize="14" textAnchor="middle" fontWeight="700">W</text>
          <text x="44" y="5" fill="#cfe3dc" fontSize="14" textAnchor="middle" fontWeight="700">E</text>
        </g>
      </svg>
      {puzzle.map.areas.map(a => {
        const value = draft.labels[a.id]
        return <button key={a.id} type="button" data-testid={`area-${a.id}`} data-drop={a.id}
          className={`ch-fc-area ch-fc-area-${a.side}${value ? ' ch-fc-filled' : ''}${drop.over === a.id ? ' ch-slot-over' : ''}${held && !value ? ' ch-slot-ready' : ''}`}
          aria-label={`${a.side === 'west' ? 'West' : 'East'} sea: ${labelText(value) ?? 'empty'}`} onClick={() => tapArea(a.id)}>
          <small>{a.side === 'west' ? 'West sea' : 'East sea'}</small>
          <strong>{labelText(value) ?? '?'}</strong>
        </button>
      })}
    </div>
    <div className="ch-tray" aria-label="Sea names">
      <div className="ch-tray-row"><span>Seas</span>
        {puzzle.labels.filter(l => !placed.has(l.id)).map(l => <button key={l.id} type="button" data-testid={`label-${l.id}`}
          className={`ch-token ch-token-sea${held === l.id ? ' ch-token-held' : ''}`} aria-pressed={held === l.id}
          {...drop.handlers(l.id, l.text)} onClick={() => { if (!drop.consumeDrag()) setHeld(held === l.id ? null : l.id) }}>{l.text}</button>)}
      </div>
    </div>
    {drop.layer}
  </div>
}

// ---------- 5.2 probe route with chargers ----------

const laterCostBadges = new Set(['launch-buoy', 'launch-reef', 'reef-kelp', 'buoy-cache', 'cache-node', 'kelp-node'])

export function ProbeRoute({ view, onDraft }: Base) {
  const puzzle = view.puzzle as PublicPuzzle<RoutePuzzle>
  const walk = view.draft as Drafts['graph-route']
  const route = view.context.route!
  const at = walk.at(-1)!
  // Drawn portrait (x and y swapped) so the map fits a phone: Launch at the top, the EARTH node at the bottom
  const nodes = new Map(puzzle.nodes.map(n => [n.id, { ...n, x: n.y, y: n.x }]))
  const edge = (a: string, b: string) => puzzle.edges.find(([x, y]) => (x === a && y === b) || (x === b && y === a))
  const out = route.remaining < 0
  const done = at === puzzle.finish
  const cells = Array.from({ length: route.capacity }, (_, i) => i < route.remaining)
  const goals = [...puzzle.requiredOrder, puzzle.finish]

  return <div className="ch-stack ch-probe">
    <div className="ch-probe-status">
      <div className={`ch-probe-power${out ? ' ch-probe-out' : route.remaining <= 2 ? ' ch-probe-low' : ''}`} role="status"
        aria-label={out ? 'Out of power' : `Power ${route.remaining} of ${route.capacity}`}>
        <span className="ch-probe-power-label">{out ? 'Out of power!' : `Power: ${route.remaining} left`}</span>
        <span className="ch-probe-cells" aria-hidden="true">{cells.map((on, i) => <i key={i} className={on ? 'on' : undefined} />)}</span>
        <small>Holds up to {route.capacity}</small>
      </div>
      <ol className="ch-route-order" aria-label="Visit in this order">
        {goals.map((stop, i) => {
          const ok = walk.includes(stop) && !out
          return <li key={stop} className={ok ? 'ch-stop-done' : undefined}>
            <span className="ch-stop-num" aria-hidden="true">{ok ? '✓' : i + 1}</span>{nodes.get(stop)?.label}
          </li>
        })}
      </ol>
    </div>
    <p className="ch-ev-help">Tap a stop next to the probe to move there. The number on a line is the power it uses. A charger adds power once.</p>
    <div className="ch-probe-map">
      <svg viewBox="0 0 350 530" role="img" aria-label="Sea floor map with power costs">
        {puzzle.edges.map(([a, b, cost]) => {
          const from = nodes.get(a)!, to = nodes.get(b)!
          const used = walk.some((stop, i) => i > 0 && edge(walk[i - 1], stop) === edge(a, b))
          const next = !out && !done && (a === at || b === at)
          const tooFar = next && cost > route.remaining
          // Keep the cost badges on their edges, clear of the stop labels.
          const t = laterCostBadges.has(`${a}-${b}`) ? .55 : .42
          const cx = from.x + (to.x - from.x) * t, cy = from.y + (to.y - from.y) * t
          return <g key={`${a}-${b}`} className={`ch-probe-edge${used ? ' used' : ''}${next ? ' next' : ''}${tooFar ? ' far' : ''}`}>
            <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} />
            <circle cx={cx} cy={cy} r="15" />
            <text x={cx} y={cy + 6}>{cost}</text>
          </g>
        })}
      </svg>
      {[...nodes.values()].map(node => {
        const boost = puzzle.chargers?.[node.id]
        const spent = route.used.includes(node.id)
        const adjacent = Boolean(edge(at, node.id))
        const canGo = adjacent && !out && !done
        return <button key={node.id} type="button" data-testid={`route-node-${node.id}`} disabled={!canGo}
          className={`ch-probe-node${at === node.id ? ' ch-probe-here' : ''}${canGo && route.reachable.includes(node.id) ? ' ch-probe-go' : ''}${node.id === puzzle.finish ? ' ch-probe-finish' : ''}`}
          aria-current={at === node.id ? 'location' : undefined}
          aria-label={`${node.label}${boost ? (spent ? ", charger used" : `, charger +${boost}`) : ""}`} style={{ left: `${node.x / 3.5}%`, top: `${node.y / 5.3}%` }} onClick={() => onDraft([...walk, node.id])}>
          {at === node.id && <span className="ch-probe-sub" aria-hidden="true">◉</span>}
          <strong>{node.label}</strong>
          {boost && <span className={`ch-probe-charge${spent ? ' spent' : ''}`}>{spent ? 'used' : `+${boost} ⚡`}</span>}
        </button>
      })}
    </div>
    <p className="ch-walk">{walk.map(stop => nodes.get(stop)?.label).join(' → ')}</p>
    <div className="row">
      <button type="button" data-testid="route-undo" disabled={walk.length <= 1} onClick={() => onDraft(walk.slice(0, -1))}>Undo</button>
      <button type="button" disabled={walk.length <= 1} onClick={() => onDraft([puzzle.start])}>Start again</button>
    </div>
  </div>
}
