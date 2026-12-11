import { useEffect, useRef, useState, type PointerEvent } from 'react'
import type { PlayMode, Puzzle } from '../contracts/chapter'
import type { Drafts, PublicPuzzle, PuzzleWidgetProps } from '../contracts/view'
import { playNarration, stopAudio } from '../audio'
import { ClueLock, SignalMap } from './ShipWidgets'
import { RepairBench, SignalMatch } from './CompassWidgets'
import { CubeKey, Negotiation } from './CommandWidgets'
import { CallerCheck, LayerStack } from './CrystalWidgets'
import { Observation, ReefSim } from './SeaWidgets'
import { RecordAuth } from './RecordWidgets'
import { FieldCheck, ProbeRoute } from './FieldWidgets'
import { CodeEntry, RuleTable, TextCompare } from './ArchiveWidgets'
import { Coverage, Crisis, Forecast, Override, PowerGrid, Schedule, Tiling, Views } from './StormWidgets'

type PublicWidgetPuzzle = { [Kind in Puzzle['type']]: PublicPuzzle<Extract<Puzzle, { type: Kind }>> }[Puzzle['type']]
type InputProps = PuzzleWidgetProps & { mode: PlayMode; onSound: (active: boolean) => void; preview: boolean }
type Props = Omit<InputProps, 'view'> & { view: Omit<InputProps['view'], 'puzzle'> & { puzzle: PublicWidgetPuzzle } }

export function hasCipherReference(view: PuzzleWidgetProps['view']) {
  const puzzle = view.puzzle as PublicWidgetPuzzle
  return puzzle.type !== 'grid-cipher' || view.context.stage === 'followUp' || view.context.items?.includes(puzzle.needsItem)
}
const digits = '0123456789'.split('')
const symbols = (pattern: string) => [...pattern].map(mark => mark === 'L' ? '▬' : '▪').join(' ')

function useSound({ onSound, preview }: Props) {
  const cleanup = useRef<() => void>()
  useEffect(() => () => cleanup.current?.(), [])
  function finish() {
    cleanup.current = undefined
    onSound(false)
  }
  function speak(id: string, text: string) {
    if (preview) return
    cleanup.current?.()
    onSound(true)
    // Wait until narration has yielded before starting another clip.
    const timer = window.setTimeout(() => playNarration(id, text, finish, finish), 40)
    cleanup.current = () => { window.clearTimeout(timer); stopAudio(); finish() }
  }
  function play(pattern: string, station?: 'music' | 'weather' | 'static') {
    if (preview || !window.AudioContext) return
    cleanup.current?.()
    stopAudio()
    onSound(true)
    const audio = new AudioContext()
    let time = audio.currentTime + .06
    if (station === 'static') {
      const buffer = audio.createBuffer(1, audio.sampleRate * .6, audio.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * .12
      const noise = audio.createBufferSource()
      noise.buffer = buffer
      noise.connect(audio.destination)
      noise.start(time)
      time += .6
    } else {
      const frequencies = station === 'music' ? [440, 554, 659, 554] : station === 'weather' ? [410, 460, 410] : []
      const notes = frequencies.length ? frequencies.map(hz => ({ hz, duration: .18 })) :
        [...pattern].map(mark => ({ hz: 720, duration: mark === 'L' ? .34 : .12 }))
      for (const { hz, duration } of notes) {
        const tone = audio.createOscillator()
        const level = audio.createGain()
        tone.frequency.value = hz
        level.gain.setValueAtTime(.13, time)
        level.gain.exponentialRampToValueAtTime(.001, time + duration)
        tone.connect(level).connect(audio.destination)
        tone.start(time)
        tone.stop(time + duration)
        time += duration + .09
      }
    }
    const timer = window.setTimeout(() => cleanup.current?.(), (time - audio.currentTime) * 1000)
    cleanup.current = () => { window.clearTimeout(timer); void audio.close(); finish() }
    void audio.resume().catch(() => cleanup.current?.())
  }
  return { speak, play }
}

function Sort(props: Props) {
  const { view, onDraft } = props
  const sound = useSound(props)
  if (view.puzzle.type !== 'sort') return null
  const { items, buckets } = view.puzzle
  const draft = view.draft as Drafts['sort']
  return <div className="ch-stack">
    {items.map(item => <div className="ch-sort-card" key={item.id} data-testid={`sort-item-${item.id}`}>
      <p>{item.text}</p>
      <div className="row ch-sort-choices" role="group" aria-label={item.text}>
        {buckets.map(bucket => <button type="button" key={bucket.id} data-testid={`sort-bucket-${bucket.id}`}
          aria-pressed={draft[item.id] === bucket.id}
          onClick={() => onDraft({ ...draft, [item.id]: bucket.id })}>{bucket.label}</button>)}
      </div>
    </div>)}
  </div>
}

function Pin({ view, onDraft }: Props) {
  const { puzzle } = view
  if (puzzle.type !== 'pin-deduction') return null
  const draft = view.draft as Drafts['pin-deduction']
  const cycle = { unknown: 'out', out: 'in', in: 'unknown' } as const
  return <div className="ch-stack">
    <table className="attempts ch-attempts"><thead><tr><th>Attempt</th><th>Exact</th><th>Misplaced</th></tr></thead>
      <tbody>{puzzle.attempts.map(({ guess, exact, misplaced }) => <tr key={guess}>
        <th>{[...guess].map((digit, i) => <span key={i} className={`ch-mark-${draft.marks[digit] ?? 'unknown'}`}>{digit}</span>)}</th>
        <td>{exact}</td><td>{misplaced}</td></tr>)}</tbody>
    </table>
    <section className="ch-notepad" aria-labelledby="ch-notepad-title">
      <h3 id="ch-notepad-title">Notepad</h3>
      <p>Tap a digit once to cross it out <b className="ch-mark-out">✕</b>, twice if it is in the password <b className="ch-mark-in">✓</b>, three times to clear.</p>
      <div className="ch-key-grid" aria-label="Digit marks" role="group">{digits.map(digit => {
        const mark = draft.marks[digit] ?? 'unknown'
        const name = { unknown: 'not marked', out: 'crossed out', in: 'in the password' }[mark]
        return <button key={digit} aria-label={`${digit}: ${name}`} className={`ch-mark-${mark}`}
          onClick={() => onDraft({ ...draft, marks: { ...draft.marks, [digit]: cycle[mark] } })}>
          {digit}{mark !== 'unknown' && <span aria-hidden="true">{mark === 'out' ? '✕' : '✓'}</span>}
        </button>
      })}</div>
    </section>
    <label className={view.context.rejected ? 'field ch-pin-field ch-pin-wrong' : 'field ch-pin-field'}>Enter the PIN<input inputMode="numeric" aria-invalid={view.context.rejected || undefined} autoComplete="off" maxLength={puzzle.length} value={draft.code}
      onChange={e => onDraft({ ...draft, code: e.target.value.replace(/\D/g, '').slice(0, puzzle.length) })} /></label>
    <div className="ch-key-grid keypad" role="group" aria-label="PIN keypad">{digits.map(digit =>
      <button key={digit} data-testid={`pin-key-${digit}`} disabled={draft.code.length >= puzzle.length}
        aria-label={`Enter ${digit}`} onClick={() => onDraft({ ...draft, code: draft.code + digit })}>{digit}</button>)}</div>
    <button disabled={!draft.code} onClick={() => onDraft({ ...draft, code: draft.code.slice(0, -1) })}>Delete digit</button>
  </div>
}

function EvidenceFilter(props: Props) {
  const { view, onDraft, onEvent, mode } = props
  const [slot, setSlot] = useState<number>()
  const [folderIndex, setFolderIndex] = useState(0)
  // Pointer drag (works with touch on iPhone, where HTML drag and drop is unreliable)
  const [dragging, setDragging] = useState<{ id: string; x: number; y: number; over?: number }>()
  const press = useRef<{ id: string; x: number; y: number; moved: boolean }>()
  const justDragged = useRef(false)
  const sound = useSound(props)
  const { puzzle, context } = view
  if (puzzle.type !== 'evidence-filter') return null
  const draft = view.draft as Drafts['evidence-filter']
  const folders = mode === 'listen' ? [puzzle.folders[folderIndex]] : puzzle.folders
  /** Put a card in a slot: the chosen slot, else the first empty one, else the last. A card is never in two slots. */
  function place(id: string, target?: number) {
    const slots = draft.slots.map(x => (x === id ? null : x))
    const at = target ?? slot ?? (slots.indexOf(null) >= 0 ? slots.indexOf(null) : slots.length - 1)
    slots[at] = id
    onDraft({ ...draft, slots })
    setSlot(undefined)
  }
  function slotAt(x: number, y: number): number | undefined {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-slot]')
    return el ? Number(el.dataset.slot) : undefined
  }
  return <div className="ch-stack">
    {context.stage !== 'challenge' && <div className="ch-tray ch-stack ch-evidence-step">
      <div className="ch-ev-slots">{draft.slots.map((id, i) => {
        const card = context.evidence?.find(c => c.id === id)
        return <button key={i} data-testid={`evidence-slot-${i + 1}`} data-slot={i}
          className={`ch-ev-slot ${card ? 'ch-ev-filled' : ''} ${dragging?.over === i ? 'ch-ev-over' : ''}`}
          disabled={context.stage === 'filter'} aria-pressed={slot === i}
          aria-label={card ? `Slot ${i + 1}: ${card.title}` : `Slot ${i + 1}: empty`}
          onClick={() => setSlot(slot === i ? undefined : i)}>
          <small>Evidence {i + 1}</small>
          {card ? <strong>{card.title}</strong> : <span>{slot === i ? 'Now tap a card' : 'Drag a card here, or tap a card'}</span>}
        </button>
      })}</div>
      {context.stage === 'evidence' && <>
        <p className="ch-ev-help">Your evidence. Drag a card into a slot, or tap a card to put it in {slot === undefined ? 'the next empty slot' : `slot ${slot + 1}`}.</p>
        <div className="ch-ev-cards" role="group" aria-label="Evidence cards">
          {context.evidence?.map(card => {
            const inSlot = draft.slots.indexOf(card.id)
            return <article key={card.id} className={`ch-ev-card ${inSlot >= 0 ? 'ch-ev-used' : ''} ${dragging?.id === card.id ? 'ch-ev-lifted' : ''}`}>
              <button data-testid={`evidence-card-${card.id}`} className="ch-ev-card-main"
                aria-label={inSlot >= 0 ? `${card.title}, in slot ${inSlot + 1}` : card.title}
                onPointerDown={e => { press.current = { id: card.id, x: e.clientX, y: e.clientY, moved: false }; e.currentTarget.setPointerCapture(e.pointerId) }}
                onPointerMove={e => {
                  const p = press.current
                  if (!p || p.id !== card.id) return
                  if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 8) return
                  p.moved = true
                  const over = slotAt(e.clientX, e.clientY)
                  setDragging({ id: card.id, x: e.clientX, y: e.clientY, over })
                }}
                onPointerUp={e => {
                  const p = press.current
                  press.current = undefined
                  if (!p?.moved) return
                  justDragged.current = true
                  setDragging(undefined)
                  const over = slotAt(e.clientX, e.clientY)
                  if (over !== undefined) place(card.id, over)
                }}
                onPointerCancel={() => { press.current = undefined; setDragging(undefined) }}
                onClick={() => { if (justDragged.current) { justDragged.current = false; return } place(card.id) }}>
                <strong>{card.title}</strong>
                {inSlot >= 0 && <span className="ch-ev-badge">In slot {inSlot + 1}</span>}
                <p>{card.text}</p>
              </button>
              <button className="ch-ev-read" onClick={() => sound.speak(card.id, card.text)}>Read card</button>
            </article>
          })}
        </div>
        {dragging && <div className="ch-ev-ghost" aria-hidden="true" style={{ left: dragging.x, top: dragging.y }}>
          {context.evidence?.find(c => c.id === dragging.id)?.title}
        </div>}
        <button data-testid="verify" className="primary" disabled={!draft.slots.every(Boolean)}
          onClick={() => onEvent(`p.${puzzle.id}.verify`)}>Verify</button>
      </>}
    </div>}
    {mode === 'listen' && <div className="row">
      <button disabled={!folderIndex} onClick={() => setFolderIndex(folderIndex - 1)}>Previous folder</button>
      <button disabled={folderIndex === puzzle.folders.length - 1} onClick={() => setFolderIndex(folderIndex + 1)}>Next folder</button>
    </div>}
    <div className="ch-folders">{folders.map(folder => {
      const picked = draft.pick === folder.id
      const enabled = context.stage === 'filter'
      // Before NOVA's guess the folders are for looking; tapping one brings her guess in now instead of after 30 s
      const looking = context.stage === 'challenge'
      const details = `${folder.id}. ${folder.name}. Lead: ${folder.lead}. Started: ${folder.started}. Updated: ${folder.updated}.`
      // The whole folder card is the button: tap to select it (filter stage), then "Open folder"
      return <article key={folder.id} data-code={folder.id} className={`ch-folder ${picked ? 'ch-folder-picked' : ''}`}>
        <button data-testid={`folder-${folder.id}`} disabled={!enabled && !looking} aria-pressed={enabled ? picked : undefined}
          onClick={() => looking ? onEvent(`puzzle.idle:${puzzle.id}:30`) : onDraft({ ...draft, pick: picked ? null : folder.id })}>
          <strong>{folder.name}</strong>
          <span>Lead: {folder.lead}</span><small>Started {folder.started} · Updated {folder.updated}</small>
          {picked && <span className="ch-folder-tick" aria-hidden="true">✓ Selected</span>}
        </button>
        {mode === 'listen' && <button onClick={() => sound.speak(`folder-${folder.id}`, details)}>Read folder</button>}
      </article>
    })}</div>
  </div>
}

function Route({ view, onDraft }: Props) {
  const { puzzle } = view
  if (puzzle.type !== 'graph-route') return null
  const walk = view.draft as Drafts['graph-route']
  const current = walk.at(-1)
  const edge = (a: string, b: string) => puzzle.edges.find(([from, to]) => from === a && to === b || from === b && to === a)
  const remaining = puzzle.energy - walk.slice(1).reduce((sum, stop, i) => sum + (edge(walk[i], stop)?.[2] ?? 0), 0)
  const nodes = new Map(puzzle.nodes.map(node => [node.id, node]))
  return <div className="ch-stack">
    <div className={`route-status ${remaining < puzzle.minimumRemaining ? 'ch-low' : ''}`}>
      <label className="ch-energy">Energy {remaining} / {puzzle.energy}
        <span className="ch-energy-bar" style={{ ['--reserve' as string]: `${(puzzle.minimumRemaining / puzzle.energy) * 100}%` }}>
          <progress max={puzzle.energy} value={Math.max(0, remaining)} />
        </span>
        <span className="ch-energy-need">Keep at least {puzzle.minimumRemaining} left at the Exit</span>
      </label>
      <ol className="ch-route-order" aria-label="Visit in this order">
        {[...puzzle.requiredOrder, puzzle.finish].map((stop, i) => {
          const done = walk.includes(stop)
          return <li key={stop} className={done ? 'ch-stop-done' : undefined}>
            <span className="ch-stop-num" aria-hidden="true">{done ? '✓' : i + 1}</span>{nodes.get(stop)?.label}
          </li>
        })}
      </ol>
    </div>
    <div className="schematic ch-route">
      <svg viewBox="0 0 530 350" aria-label="Research base route with energy costs" role="img">
        {puzzle.edges.map(([a, b, cost]) => {
          const from = nodes.get(a)!
          const to = nodes.get(b)!
          const used = walk.some((stop, i) => i > 0 && edge(walk[i - 1], stop) === edge(a, b))
          return <g key={`${a}-${b}`} className={used ? 'used' : undefined}>
            <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} />
            <text className="map-label" x={(from.x + to.x) / 2} y={(from.y + to.y) / 2}>{cost}</text>
          </g>
        })}
      </svg>
      {puzzle.nodes.map(node => <button key={node.id} data-testid={`route-node-${node.id}`} disabled={!current || !edge(current, node.id)}
        aria-current={current === node.id ? 'location' : undefined}
        style={{ left: `${node.x / 5.3}%`, top: `${node.y / 3.5}%` }} onClick={() => onDraft([...walk, node.id])}>
        {node.label}
      </button>)}
    </div>
    <p className="ch-walk">{walk.map(stop => nodes.get(stop)?.label).join(' → ')}</p>
    <div className="row"><button data-testid="route-undo" disabled={walk.length <= 1} onClick={() => onDraft(walk.slice(0, -1))}>Undo</button>
      <button disabled={walk.length <= 1} onClick={() => onDraft([puzzle.start])}>Reset</button></div>
  </div>
}

function Sequence(props: Props) {
  const { view, onDraft } = props
  // While dragging, the list reorders live; the draft is sent when the finger lifts
  const [live, setLive] = useState<string[]>()
  const press = useRef<{
    id: string
    y: number
    moved: boolean
    logSlots?: { top: number; bottoms: number[]; next: string[] }
  }>()
  const list = useRef<HTMLOListElement>(null)
  const sound = useSound(props)
  if (view.puzzle.type !== 'sequence') return null
  const puzzle = view.puzzle
  const projectLog = puzzle.id === '6.2'
  const draft = view.draft as Drafts['sequence']
  // Older saves started with empty slots: show the pieces in their starting order instead
  const order = live ?? (draft.every(Boolean) ? draft as string[] : puzzle.pieces.map(piece => piece.id))
  function move(id: string, x: number, y: number) {
    const slots = press.current?.logSlots
    let to: number
    if (slots && list.current) {
      // Keep the drop slots fixed during preview reordering, even when page heights differ.
      const bounds = list.current.getBoundingClientRect()
      const offset = y - bounds.top
      if (x < bounds.left || x > bounds.right || offset < slots.top) return
      to = slots.bottoms.findIndex(bottom => offset <= bottom)
      if (to < 0) return
    } else {
      const row = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-index]')
      if (!row) return
      to = Number(row.dataset.index)
    }
    const visibleOrder = slots?.next ?? order
    if (to === visibleOrder.indexOf(id)) return
    const next = visibleOrder.filter(piece => piece !== id)
    next.splice(to, 0, id)
    if (slots) slots.next = next
    setLive(next)
  }
  return <ol ref={list} className={projectLog ? "ch-reorder ch-project-log" : "ch-reorder"}
    aria-label={projectLog ? "Project log pages, drag to reorder" : "Note pieces, drag to reorder"}>{order.map((id, i) => {
    const piece = puzzle.pieces.find(p => p.id === id)!
    return <li key={id} data-index={i} className={live && press.current?.id === id ? 'ch-reorder-lifted' : undefined}>
      <span className="ch-reorder-num" aria-hidden="true">{i + 1}</span>
      <div data-testid={`piece-${id}`} className="ch-reorder-piece" role="button" tabIndex={0} aria-label={`${i + 1}: ${piece.text}`}
        onPointerDown={e => {
          const drag: NonNullable<typeof press.current> = { id, y: e.clientY, moved: false }
          if (projectLog && list.current) {
            const top = list.current.getBoundingClientRect().top
            const rows = Array.from(list.current.children, row => row.getBoundingClientRect())
            drag.logSlots = {
              top: rows[0].top - top,
              bottoms: rows.map((row, i) => (row.bottom + (rows[i + 1]?.top ?? row.bottom)) / 2 - top),
              next: order,
            }
          }
          press.current = drag
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={e => {
          const p = press.current
          if (!p || p.id !== id) return
          if (!p.moved && Math.abs(e.clientY - p.y) < 6) return
          p.moved = true
          move(id, e.clientX, e.clientY)
          if (!live && !p.logSlots) setLive(order)
        }}
        onPointerUp={e => {
          const p = press.current
          if (p?.moved && p.logSlots) move(id, e.clientX, e.clientY)
          press.current = undefined
          const next = p?.logSlots?.next ?? live
          if (p?.moved && next) onDraft(next)
          setLive(undefined)
        }}
        onPointerCancel={() => { press.current = undefined; setLive(undefined) }}>
        <span className="ch-reorder-grip" aria-hidden="true">⋮⋮</span>{piece.text}
      </div>
      <button onClick={() => sound.speak(projectLog ? `ch06:log.${piece.id}` : piece.id, piece.text)} aria-label={`Listen to ${piece.text}`}>▶</button>
    </li>
  })}</ol>
}

function Dials({ view, onDraft }: Props) {
  const { puzzle } = view
  const startY = useRef<number>()
  if (puzzle.type !== 'dial-lock') return null
  const code = view.draft as string
  function turn(i: number, delta: number) {
    const digit = (Number(code[i]) + delta + 10) % 10
    onDraft(code.slice(0, i) + digit + code.slice(i + 1))
  }
  function release(e: PointerEvent, i: number) {
    if (startY.current === undefined) return
    const offset = startY.current - e.clientY
    startY.current = undefined
    if (Math.abs(offset) >= 16) turn(i, Math.sign(offset))
  }
  return <><blockquote>{puzzle.note}</blockquote><div className="ch-dials">{[...code].map((digit, i) =>
    <div key={i} className="ch-dial">
      <button data-testid={`dial-${i + 1}-up`} aria-label={`Increase dial ${i + 1}`} onClick={() => turn(i, 1)}>▲</button>
      <output onPointerDown={e => { startY.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId) }}
        onPointerUp={e => release(e, i)} onPointerCancel={() => { startY.current = undefined }}>{digit}</output>
      <button data-testid={`dial-${i + 1}-down`} aria-label={`Decrease dial ${i + 1}`} onClick={() => turn(i, -1)}>▼</button>
    </div>)}</div></>
}

function Tuner(props: Props) {
  const { view, onDraft } = props
  const sound = useSound(props)
  // The engine decides what the radio picks up; play its cue whenever a new one arrives.
  const cue = view.context.cue
  useEffect(() => {
    if (!cue) return
    if (cue.sound === 'network') sound.play('SLSSL')
    else sound.play('', cue.sound)
  }, [cue?.count]) // eslint-disable-line react-hooks/exhaustive-deps
  if (view.puzzle.type !== 'tuner') return null
  const puzzle = view.puzzle
  const frequency = view.draft as number
  function tune(value: number) {
    onDraft(Math.max(puzzle.min, Math.min(puzzle.max, Math.round(value * 10) / 10)))
  }
  const heard = cue && { music: 'Playing: ♪ Music', weather: 'Playing: ☁ Weather report', static: '〰 Static', network: '• • — Beeps!' }[cue.sound]
  return <div className="ch-stack ch-radio">
    <div className="ch-radio-papers">
      <section className="ch-radio-log"><h3>Reception log · tonight</h3>
        <table><thead><tr><th>Time</th><th>Frequency</th></tr></thead>
          <tbody>{puzzle.log.map(row => <tr key={row.time}><td>{row.time}</td><td>{row.frequency.toFixed(1)} MHz</td></tr>)}</tbody>
        </table>
      </section>
      <section className="ch-radio-manual"><h3>Radio manual</h3>{puzzle.manual.map(line => <p key={line}>{line}</p>)}</section>
    </div>
    <section className="ch-radio-panel" aria-label="Radio">
      <div className={view.context.rejected ? 'ch-radio-display ch-radio-wrong' : 'ch-radio-display'}>
        <output className="ch-frequency" aria-live="polite">{frequency.toFixed(1)}<small> MHz</small></output>
        <span className="ch-radio-heard" aria-live="polite">{view.context.rejected ? '✕ No signal from the network here' : heard ?? '〰 Static'}</span>
      </div>
      <input aria-label="Frequency" type="range" min={puzzle.min} max={puzzle.max} step={puzzle.step} value={frequency}
        onChange={e => tune(Number(e.target.value))} />
      <div className="ch-radio-scale" aria-hidden="true"><span>{puzzle.min.toFixed(1)}</span><span>{puzzle.max.toFixed(1)}</span></div>
      <div className="ch-radio-buttons">
        <button data-testid="tuner-minus-1" disabled={frequency <= puzzle.min} onClick={() => tune(frequency - 1)}>−1.0</button>
        <button data-testid="tuner-minus" disabled={frequency <= puzzle.min} onClick={() => tune(frequency - puzzle.step)}>−{puzzle.step}</button>
        <button data-testid="tuner-plus" disabled={frequency >= puzzle.max} onClick={() => tune(frequency + puzzle.step)}>+{puzzle.step}</button>
        <button data-testid="tuner-plus-1" disabled={frequency >= puzzle.max} onClick={() => tune(frequency + 1)}>+1.0</button>
      </div>
    </section>
  </div>
}

function useFill(draft: (string | null)[], change: (draft: (string | null)[]) => void) {
  const [position, select] = useState(Math.max(0, draft.indexOf(null)))
  function fill(value: string) {
    change(draft.map((previous, i) => i === position ? value : previous))
    if (position + 1 < draft.length) select(position + 1)
  }
  return { position, select, fill }
}

function Lookup(props: Props) {
  const { view, onDraft } = props
  const draft = view.draft as Drafts['lookup-fill']
  const [selected, setSelected] = useState(Math.max(0, draft.indexOf(null)))
  const [dragging, setDragging] = useState<{ value: string; x: number; y: number; over?: number }>()
  const press = useRef<{ value: string; x: number; y: number; moved: boolean }>()
  const justDragged = useRef(false)
  const sound = useSound(props)
  const { puzzle } = view
  if (puzzle.type !== 'lookup-fill') return null
  function put(value: string, at = selected) {
    const next = draft.map((v, i) => i === at ? value : v)
    onDraft(next)
    // Move on to the next empty signal after this one, else the first empty one, else stay
    const after = next.findIndex((v, i) => !v && i > at)
    const first = next.indexOf(null)
    setSelected(after >= 0 ? after : first >= 0 ? first : at)
  }
  function slotAt(x: number, y: number) {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-slot]')
    return el ? Number(el.dataset.slot) : undefined
  }
  return <div className="ch-stack ch-signal">
    {/* The signals are only heard, never shown as symbols: seeing them would give the answer away */}
    <h3>The 9 signals</h3>
    <ol className="ch-signal-slots">{puzzle.groups.map((group, i) => {
      const value = draft[i]
      return <li key={i} data-slot={i}
        className={`ch-signal-slot ${i === selected ? 'ch-signal-selected' : ''} ${value ? 'ch-signal-filled' : ''} ${dragging?.over === i ? 'ch-signal-over' : ''}`}>
        <small>Signal {i + 1}</small>
        <button data-testid={`beep-play-${i + 1}`} className="ch-signal-play" aria-label={`Play signal ${i + 1}`}
          onClick={() => { setSelected(i); sound.play(group) }}>▶</button>
        <button data-testid={`slot-${i + 1}`} className="ch-signal-value" aria-pressed={i === selected}
          aria-label={value ? `Signal ${i + 1}: ${value}` : `Signal ${i + 1}: empty`} onClick={() => setSelected(i)}>
          {value ?? 'Drop here'}
        </button>
        {value && <button className="ch-signal-clear" aria-label={`Clear signal ${i + 1}`}
          onClick={() => { onDraft(draft.map((v, k) => k === i ? null : v)); setSelected(i) }}>✕</button>}
      </li>
    })}</ol>
    <h3>Beep table</h3>
    <p className="ch-ev-help">Drag a number onto a signal, or tap a number to put it in signal {selected + 1}. ▶ plays its beeps.</p>
    <div className="ch-signal-options">{puzzle.table.map(row => <div key={row.value}
      className={`ch-signal-option ${dragging?.value === row.value ? 'ch-ev-lifted' : ''}`}>
      <button data-testid={`table-row-${row.value}`} className="ch-signal-chip"
        onPointerDown={e => { press.current = { value: row.value, x: e.clientX, y: e.clientY, moved: false }; e.currentTarget.setPointerCapture(e.pointerId) }}
        onPointerMove={e => {
          const p = press.current
          if (!p || p.value !== row.value) return
          if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 8) return
          p.moved = true
          setDragging({ value: row.value, x: e.clientX, y: e.clientY, over: slotAt(e.clientX, e.clientY) })
        }}
        onPointerUp={e => {
          const p = press.current
          press.current = undefined
          if (!p?.moved) return
          justDragged.current = true
          setDragging(undefined)
          const over = slotAt(e.clientX, e.clientY)
          if (over !== undefined) put(row.value, over)
        }}
        onPointerCancel={() => { press.current = undefined; setDragging(undefined) }}
        onClick={() => { if (justDragged.current) { justDragged.current = false; return } put(row.value) }}>
        <strong>{row.value}</strong><span>{symbols(row.pattern)}</span>
      </button>
      <button className="ch-signal-option-play" aria-label={`Play pattern ${row.value}`} onClick={() => sound.play(row.pattern)}>▶</button>
    </div>)}</div>
    {dragging && <div className="ch-ev-ghost" aria-hidden="true" style={{ left: dragging.x, top: dragging.y }}>{dragging.value}</div>}
  </div>
}

export function CipherTable({ grid, onLetter }: { grid: string[][]; onLetter?: (letter: string) => void }) {
  const [letters, setLetters] = useState<string[]>([])
  return <><table className="ch-cipher" aria-label="Cipher table"><thead><tr><td />{grid.map((_, i) => <th key={i} scope="col">{i + 1}</th>)}</tr></thead>
    <tbody>{grid.map((row, r) => <tr key={r}><th scope="row">{r + 1}</th>
      {row.map((cell, c) => <td key={c}>{onLetter ? <button data-testid={`grid-cell-${r + 1}-${c + 1}`}
        onClick={() => {
          const options = cell.split('/')
          if (options.length > 1) setLetters(options)
          else { setLetters([]); onLetter(cell) }
        }}>{cell}</button> : cell}</td>)}
    </tr>)}</tbody>
  </table>
    {!!letters.length && onLetter && <div className="row" aria-label="Choose a letter">
      {letters.map(letter => <button key={letter} onClick={() => { onLetter(letter); setLetters([]) }}>{letter}</button>)}
    </div>}
  </>
}

function Grid({ view, onDraft }: Props) {
  const { puzzle, context } = view
  const draft = view.draft as Drafts['grid-cipher']
  const { position, select, fill } = useFill(draft.letters, letters => onDraft({ ...draft, letters }))
  if (puzzle.type !== 'grid-cipher') return null
  if (context.stage === 'followUp') return <div className="ch-stack">
    <p>{puzzle.followUp.prompt}</p>{puzzle.followUp.options.map(option =>
      <button key={option.id} data-testid={`museum-${option.id}`} aria-pressed={draft.followUp === option.id}
        onClick={() => onDraft({ ...draft, followUp: option.id })}>{option.label}</button>)}
  </div>
  const active = context.items?.includes(puzzle.needsItem)
  const numbers = Array.isArray(context.carried) ? context.carried : puzzle.message
  return <div className="ch-stack">
    <div className="ch-nine">{numbers.map((number, i) => <button key={i} disabled={!active} data-testid={`slot-${i + 1}`}
      aria-pressed={position === i} onClick={() => select(i)}>{number}<strong>{draft.letters[i] ?? '—'}</strong></button>)}</div>
    {active && <CipherTable grid={puzzle.grid} onLetter={fill} />}
  </div>
}

const widgets = {
  forecast: Forecast, 'power-grid': PowerGrid, tiling: Tiling, schedule: Schedule, coverage: Coverage, views: Views, override: Override, crisis: Crisis,
  'layer-stack': LayerStack, 'caller-check': CallerCheck,
  negotiation: Negotiation, 'cube-key': CubeKey,
  observation: Observation, 'reef-sim': ReefSim,
  'clue-lock': ClueLock, 'signal-map': SignalMap, 'compass-repair': RepairBench, 'signal-match': SignalMatch, 'field-check': FieldCheck, 'record-auth': RecordAuth,
  'code-entry': CodeEntry, 'text-compare': TextCompare, 'rule-table': RuleTable,
  sort: Sort, 'pin-deduction': Pin, 'evidence-filter': EvidenceFilter, 'graph-route': (props: Props) => props.view.puzzle.type === 'graph-route' && props.view.puzzle.chargers ? <ProbeRoute {...props} /> : <Route {...props} />,
  sequence: Sequence, 'dial-lock': Dials, tuner: Tuner, 'lookup-fill': Lookup, 'grid-cipher': Grid,
}
export function Widgets(props: InputProps) {
  const Widget = widgets[props.view.puzzle.type]
  return <Widget {...props} view={{ ...props.view, puzzle: props.view.puzzle as PublicWidgetPuzzle }} />
}
