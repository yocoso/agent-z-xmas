/**
 * Chapter 5 puzzle widgets: checking the arch with your own eyes (5.1: tap what you see, catch NOVA's wrong
 * sentence, label the probe map) and steering the probe with chargers (5.2). They draw what the engine says
 * (stage, power left, reachable stops) and send drafts back; no answer checking here.
 */
import { useState } from 'react'
import type { FieldCheckPuzzle, RoutePuzzle } from '../contracts/chapter'
import type { Drafts, PublicPuzzle, PuzzleWidgetProps } from '../contracts/view'
import { useDrop } from './ArchiveWidgets'
import { Avatar } from './Avatar'

type Base = Omit<PuzzleWidgetProps, 'view'> & { view: PuzzleWidgetProps['view'] }

// ---------- 5.1 field check ----------

/** Where each feature sits on the drawing, in percent of its width and height. */
const spots: Record<string, { x: number; y: number }> = {
  arch: { x: 74, y: 15 }, waves: { x: 21, y: 66 }, calm: { x: 79, y: 66 }, compass: { x: 23, y: 44 },
}

/** Land's End seen from the boat: Pacific with waves on the left (west), calm Sea of Cortez on the right (east). */
function ArchPicture() {
  return <svg viewBox="0 0 600 320" aria-hidden="true">
    <defs>
      <linearGradient id="fc-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fd0ef" /><stop offset="1" stopColor="#dff3f7" /></linearGradient>
    </defs>
    <rect width="600" height="320" fill="url(#fc-sky)" />
    {/* West: the Pacific, dark and rough */}
    <path d="M0 120 H290 L250 320 H0 Z" fill="#1f5f8f" />
    {[150, 190, 230, 270].map((y, i) => <path key={y} d={`M${10 + i * 8} ${y} q20 -14 40 0 t40 0 t40 0 t40 0`} fill="none" stroke="#e8f6ff" strokeWidth="5" strokeLinecap="round" />)}
    {/* East: the Sea of Cortez, light and flat */}
    <path d="M310 120 H600 V320 H350 Z" fill="#48b7c9" />
    {[170, 230, 285].map(y => <line key={y} x1="420" x2="560" y1={y} y2={y} stroke="#bfeef3" strokeWidth="3" strokeLinecap="round" />)}
    {/* The rocky spit and the arch at its tip */}
    <path d="M250 320 L270 150 Q300 70 330 150 L350 320 Z" fill="#b98a5e" />
    <path d="M262 130 Q300 20 338 130 L322 130 Q300 66 278 130 Z" fill="#9b6d45" />
    {/* Beaches on each side of the rock */}
    <path d="M230 320 L258 210 L268 320 Z" fill="#f1d9a6" />
    <path d="M332 320 L342 210 L372 320 Z" fill="#f1d9a6" />
    {/* "No swimming" sign on the wavy side */}
    <rect x="190" y="228" width="34" height="26" rx="3" fill="#fff" stroke="#c0392b" strokeWidth="3" />
    <line x1="207" y1="254" x2="207" y2="278" stroke="#5b4636" strokeWidth="4" />
    <line x1="194" y1="231" x2="220" y2="251" stroke="#c0392b" strokeWidth="3" />
    {/* Compass in the corner */}
    <circle cx="66" cy="62" r="40" fill="#fdf6e3" stroke="#5b4636" strokeWidth="3" />
    <path d="M66 30 L74 62 L66 94 L58 62 Z" fill="#c0392b" />
    <text x="66" y="22" fontSize="16" textAnchor="middle" fill="#3b2a1e" fontWeight="700">N</text>
    <text x="14" y="68" fontSize="16" textAnchor="middle" fill="#3b2a1e" fontWeight="700">W</text>
    <text x="118" y="68" fontSize="16" textAnchor="middle" fill="#3b2a1e" fontWeight="700">E</text>
  </svg>
}

export function FieldCheck({ view, onDraft }: Base) {
  const puzzle = view.puzzle as PublicPuzzle<FieldCheckPuzzle>
  const draft = view.draft as Drafts['field-check']
  const { stage, rejected } = view.context
  const [held, setHeld] = useState<string | null>(null)
  const place = (label: string, area: string) => {
    const labels = { ...draft.labels }
    for (const k of Object.keys(labels)) if (labels[k] === label) labels[k] = null
    labels[area] = label
    onDraft({ ...draft, labels })
    setHeld(null)
  }
  const drop = useDrop<string>(place)

  const notes = <article className="ch-fc-notes" aria-label="Your notes">
    <h3>Your notes <small>{draft.noted.length} / {puzzle.features.length}</small></h3>
    <ol>{puzzle.features.map(f => {
      const seen = draft.noted.includes(f.id)
      return <li key={f.id} className={seen ? undefined : 'ch-fc-empty'}>{seen ? f.note : '…'}</li>
    })}</ol>
  </article>

  const screen = <p className="ch-repair-screen" role="status">
    {puzzle.screen.split(' · ').map(part => <span key={part}>{part}</span>)}
  </p>

  if (stage === 'observe') return <div className="ch-stack ch-fc">
    {screen}
    <p className="ch-ev-help">Look at the arch, or at this picture. Tap the four things you see.</p>
    <div className="ch-fc-picture">
      <ArchPicture />
      {puzzle.features.map(f => {
        const seen = draft.noted.includes(f.id)
        return <button key={f.id} type="button" data-testid={`feature-${f.id}`} className={`ch-fc-spot${seen ? ' ch-fc-seen' : ''}`}
          style={{ left: `${spots[f.id]?.x ?? 50}%`, top: `${spots[f.id]?.y ?? 50}%` }} aria-pressed={seen}
          onClick={() => { if (!seen) onDraft({ ...draft, noted: [...draft.noted, f.id] }) }}>
          <span aria-hidden="true">{seen ? '✓' : '?'}</span>{f.label}
        </button>
      })}
    </div>
    {notes}
  </div>

  if (stage === 'correct') return <div className="ch-stack ch-fc">
    {notes}
    <article className="ch-fc-claims" aria-label="NOVA's description">
      <h3><Avatar speaker="NOVA" /> NOVA's map description</h3>
      <p className="ch-ev-help">One sentence is wrong. Tap it.</p>
      <ol>{puzzle.claims.map((text, i) => <li key={text}>
        <button type="button" data-testid={`claim-${i}`} aria-pressed={draft.claim === i}
          className={`ch-fc-claim${draft.claim === i ? ' ch-fc-picked' : ''}${rejected && draft.claim === i ? ' ch-fc-wrong' : ''}`}
          onClick={() => onDraft({ ...draft, claim: i, fix: null })}>{text}</button>
      </li>)}</ol>
    </article>
    {draft.claim !== null && <article className="ch-fc-fixes" aria-label="Fix">
      <h3>What should it say?</h3>
      <div role="group">{puzzle.fixes.map(f => <button key={f.id} type="button" data-testid={`fix-${f.id}`} aria-pressed={draft.fix === f.id}
        className={`ch-fc-fix${draft.fix === f.id ? ' ch-fc-picked' : ''}`} onClick={() => onDraft({ ...draft, fix: f.id })}>{f.text}</button>)}</div>
    </article>}
  </div>

  // label: the probe map, with the two seas still blank
  const labelText = (id: string | null) => puzzle.labels.find(l => l.id === id)?.text
  const placed = new Set(Object.values(draft.labels).filter(Boolean))
  const tapArea = (area: string) => {
    if (held) return place(held, area)
    if (draft.labels[area]) onDraft({ ...draft, labels: { ...draft.labels, [area]: null } })
  }
  const beach = (side: string) => puzzle.map.places.find(p => p.side === side)?.label
  return <div className="ch-stack ch-fc">
    <p className="ch-ev-help">Drag each sea name onto its side of the probe map (or tap a name, then a sea). Tap a filled sea to empty it.</p>
    <div className="ch-fc-map">
      <svg viewBox="0 0 600 340" aria-hidden="true">
        <rect width="600" height="340" fill="#0e2024" />
        <path d="M262 340 L280 120 Q300 60 320 120 L338 340 Z" fill="#5a4a36" stroke="#c8a776" strokeWidth="3" />
        <path d="M282 104 Q300 50 318 104" fill="none" stroke="#f1d9a6" strokeWidth="6" />
        <text x="300" y="40" fill="#f1d9a6" fontSize="16" textAnchor="middle" fontWeight="700">The arch</text>
        <text x="250" y="318" fill="#f1d9a6" fontSize="17" textAnchor="end" fontWeight="700">{beach('west')}</text>
        <text x="350" y="318" fill="#f1d9a6" fontSize="17" textAnchor="start" fontWeight="700">{beach('east')}</text>
        <g transform="translate(548 286)">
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
        {puzzle.labels.some(l => !placed.has(l.id))
          ? puzzle.labels.filter(l => !placed.has(l.id)).map(l => <button key={l.id} type="button" data-testid={`label-${l.id}`}
            className={`ch-token ch-token-sea${held === l.id ? ' ch-token-held' : ''}`} aria-pressed={held === l.id}
            {...drop.handlers(l.id, l.text)} onClick={() => { if (!drop.consumeDrag()) setHeld(held === l.id ? null : l.id) }}>{l.text}</button>)
          : <em className="ch-tray-done">All placed.</em>}
      </div>
    </div>
    {notes}
    {drop.layer}
  </div>
}

// ---------- 5.2 probe route with chargers ----------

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
          // Cost badge a little off the middle so badges of crossing lines don't overlap
          const cx = from.x + (to.x - from.x) * .42, cy = from.y + (to.y - from.y) * .42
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
