import { useEffect, useRef, useState, type DragEvent, type PointerEvent } from 'react'
import type { PlayMode, Puzzle } from '../contracts/chapter'
import type { Drafts, PublicPuzzle, PuzzleWidgetProps } from '../contracts/view'
import { playNarration, stopAudio } from '../audio'

type PublicWidgetPuzzle = { [Kind in Puzzle['type']]: PublicPuzzle<Extract<Puzzle, { type: Kind }>> }[Puzzle['type']]
type InputProps = PuzzleWidgetProps & { mode: PlayMode; onSound: (active: boolean) => void; preview: boolean }
type Props = Omit<InputProps, 'view'> & { view: Omit<InputProps['view'], 'puzzle'> & { puzzle: PublicWidgetPuzzle } }

export function hasCipherReference(view: PuzzleWidgetProps['view']) {
  const puzzle = view.puzzle as PublicWidgetPuzzle
  return puzzle.type !== 'grid-cipher' || view.context.stage === 'followUp' || view.context.items?.includes(puzzle.needsItem)
}
const digits = '0123456789'.split('')
const symbols = (pattern: string) => [...pattern].map(mark => mark === 'L' ? '▬' : '▪').join(' ')

function drag(event: DragEvent, id: string) {
  event.dataTransfer.setData('text/plain', id)
}

function drop(event: DragEvent, place: (id: string) => void) {
  event.preventDefault()
  place(event.dataTransfer.getData('text/plain'))
}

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

function Sort({ view, onDraft }: Props) {
  const [selected, select] = useState<string>()
  if (view.puzzle.type !== 'sort') return null
  const puzzle = view.puzzle
  const draft = view.draft as Drafts['sort']
  function place(id: string, bucket: string | null) {
    if (!puzzle.items.some(item => item.id === id)) return
    onDraft({ ...draft, [id]: bucket })
    select(undefined)
  }
  function card(item: typeof puzzle.items[number]) {
    return <button key={item.id} draggable onDragStart={e => drag(e, item.id)} data-testid={`sort-item-${item.id}`}
      aria-pressed={selected === item.id} onClick={() => select(selected === item.id ? undefined : item.id)}>{item.text}</button>
  }
  return <div className="ch-stack">
    <div className="ch-stack" onDragOver={e => e.preventDefault()} onDrop={e => drop(e, id => place(id, null))}>
      {puzzle.items.filter(item => !draft[item.id]).map(card)}
    </div>
    <div className="ch-pair">{puzzle.buckets.map(bucket => <div className="ch-stack ch-tray" key={bucket.id}
      onDragOver={e => e.preventDefault()} onDrop={e => drop(e, id => place(id, bucket.id))}>
      <button data-testid={`sort-bucket-${bucket.id}`} onClick={() => selected && place(selected, bucket.id)}>{bucket.label}</button>
      {puzzle.items.filter(item => draft[item.id] === bucket.id).map(card)}
    </div>)}</div>
  </div>
}

function Pin({ view, onDraft }: Props) {
  const { puzzle } = view
  if (puzzle.type !== 'pin-deduction') return null
  const draft = view.draft as Drafts['pin-deduction']
  const cycle = { unknown: 'out', out: 'in', in: 'unknown' } as const
  return <div className="ch-stack">
    <table className="attempts"><thead><tr><th>Attempt</th><th>Exact</th><th>Misplaced</th></tr></thead>
      <tbody>{puzzle.attempts.map(({ guess, exact, misplaced }) => <tr key={guess}><th>{guess}</th>
        <td aria-label={String(exact)}>{'●'.repeat(exact) || '—'}</td>
        <td aria-label={String(misplaced)}>{'○'.repeat(misplaced) || '—'}</td></tr>)}</tbody>
    </table>
    <div className="ch-key-grid" aria-label="Digit marks" role="group">{digits.map(digit => {
      const mark = draft.marks[digit] ?? 'unknown'
      return <button key={digit} aria-label={`${digit}: ${mark}`} className={`ch-mark-${mark}`}
        onClick={() => onDraft({ ...draft, marks: { ...draft.marks, [digit]: cycle[mark] } })}>{digit}</button>
    })}</div>
    <details><summary>Position notes</summary>
      {Array.from({ length: puzzle.length }, (_, i) => {
        const position = i + 1
        const marks = draft.positions[position] ?? []
        return <fieldset key={i}><legend>Position {position}</legend><div className="ch-key-grid">
          {digits.map(digit => <button key={digit} aria-pressed={marks.includes(digit)} onClick={() =>
            onDraft({ ...draft, positions: { ...draft.positions, [position]: marks.includes(digit) ?
              marks.filter(d => d !== digit) : [...marks, digit] } })}>{digit}</button>)}
        </div></fieldset>
      })}
    </details>
    <label className="field">PIN<input inputMode="numeric" autoComplete="off" maxLength={puzzle.length} value={draft.code}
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
  const sound = useSound(props)
  const { puzzle, context } = view
  if (puzzle.type !== 'evidence-filter') return null
  const draft = view.draft as Drafts['evidence-filter']
  const folders = mode === 'listen' ? [puzzle.folders[folderIndex]] : puzzle.folders
  function toggle(id: string) {
    const greyed = draft.greyed.includes(id) ? draft.greyed.filter(x => x !== id) : [...draft.greyed, id]
    onDraft({ ...draft, greyed, pick: greyed.includes(draft.pick ?? '') ? null : draft.pick })
  }
  return <div className="ch-stack">
    {context.stage !== 'challenge' && <div className="ch-tray ch-stack">
      <div className="row">{draft.slots.map((id, i) => <button key={i} data-testid={`evidence-slot-${i + 1}`}
        disabled={context.stage === 'filter'} aria-expanded={slot === i}
        onClick={() => setSlot(slot === i ? undefined : i)}>{context.evidence?.find(card => card.id === id)?.title ?? `Evidence ${i + 1}`}</button>)}</div>
      {slot !== undefined && <div className="ch-stack" role="group" aria-label="Evidence journal">
        {context.evidence?.map(card => <article key={card.id} className="ch-evidence">
          <button data-testid={`evidence-card-${card.id}`} onClick={() => {
            onDraft({ ...draft, slots: draft.slots.map((id, i) => i === slot ? card.id : id) })
            setSlot(undefined)
          }}>{card.title}</button>
          <p>{card.text}</p>
          <button onClick={() => sound.speak(card.id, card.text)}>Read card</button>
        </article>)}
      </div>}
      {context.stage === 'evidence' && <button data-testid="verify" disabled={!draft.slots.every(Boolean)}
        onClick={() => onEvent(`p.${puzzle.id}.verify`)}>Verify</button>}
    </div>}
    {mode === 'listen' && <div className="row">
      <button disabled={!folderIndex} onClick={() => setFolderIndex(folderIndex - 1)}>Previous folder</button>
      <button disabled={folderIndex === puzzle.folders.length - 1} onClick={() => setFolderIndex(folderIndex + 1)}>Next folder</button>
    </div>}
    <div className="ch-folders">{folders.map(folder => {
      const filtered = draft.greyed.includes(folder.id)
      const enabled = context.stage === 'filter'
      const details = `${folder.id}. ${folder.name}. Lead: ${folder.lead}. Started: ${folder.started}. Updated: ${folder.updated}.`
      return <article key={folder.id} className={`ch-tray ch-stack ${filtered ? 'ch-filtered' : ''}`}>
        <button data-testid={`folder-${folder.id}`} disabled={!enabled} aria-pressed={filtered} onClick={() => toggle(folder.id)}>
          {folder.id} · {folder.name}
        </button>
        <span>{folder.lead}</span><small>Started {folder.started} · Updated {folder.updated}</small>
        {mode === 'listen' && <button onClick={() => sound.speak(`folder-${folder.id}`, details)}>Read folder</button>}
        {enabled && !filtered && <button aria-pressed={draft.pick === folder.id}
          onClick={() => onDraft({ ...draft, pick: folder.id })}>Select {folder.name}</button>}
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
      <label>Energy {remaining} / {puzzle.energy} <progress max={puzzle.energy} value={Math.max(0, remaining)} /></label>
      <ul>{puzzle.requiredOrder.map(stop => <li key={stop}>{walk.includes(stop) ? '✓' : '○'} {nodes.get(stop)?.label}</li>)}</ul>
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
  const [selected, select] = useState<string>()
  const sound = useSound(props)
  if (view.puzzle.type !== 'sequence') return null
  const puzzle = view.puzzle
  const draft = view.draft as Drafts['sequence']
  function place(id: string, i: number) {
    if (!puzzle.pieces.some(piece => piece.id === id)) return
    onDraft(draft.map((piece, j) => j === i ? id : piece === id ? draft[i] : piece))
    select(undefined)
  }
  return <div className="ch-stack">
    <ol className="ch-sequence">{draft.map((id, i) =>
      <li key={i} onDragOver={e => e.preventDefault()} onDrop={e => drop(e, piece => place(piece, i))}>
        <button data-testid={`slot-${i + 1}`} onClick={() => selected ? place(selected, i) : id && select(id)}>
          {puzzle.pieces.find(piece => piece.id === id)?.text ?? `Slot ${i + 1}`}
        </button>
      </li>)}</ol>
    {puzzle.pieces.map(piece => <div className="ch-piece" key={piece.id}>
      <button data-testid={`piece-${piece.id}`} draggable onDragStart={e => drag(e, piece.id)}
        aria-pressed={selected === piece.id} onClick={() => select(selected === piece.id ? undefined : piece.id)}>{piece.text}</button>
      <button onClick={() => sound.speak(piece.id, piece.text)} aria-label={`Listen to ${piece.text}`}>▶</button>
    </div>)}
  </div>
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
  const { view, onDraft, onEvent } = props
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
  function listen() {
    onEvent(`p.${puzzle.id}.listen`)
  }
  return <div className="ch-stack">
    <div className="ch-pair">
      <section><h3>Reception log</h3><ul>{puzzle.log.map(row =>
        <li key={row.time}>{row.time} · {row.frequency.toFixed(1)} MHz</li>)}</ul></section>
      <details><summary>Radio manual</summary>{puzzle.manual.map(line => <p key={line}>{line}</p>)}</details>
    </div>
    <output className="ch-frequency">{frequency.toFixed(1)} MHz</output>
    <input aria-label="Frequency" type="range" min={puzzle.min} max={puzzle.max} step={puzzle.step} value={frequency}
      onChange={e => tune(Number(e.target.value))} />
    <div className="row">
      <button data-testid="tuner-minus" disabled={frequency <= puzzle.min} onClick={() => tune(frequency - puzzle.step)}>−{puzzle.step}</button>
      <button data-testid="tuner-plus" disabled={frequency >= puzzle.max} onClick={() => tune(frequency + puzzle.step)}>+{puzzle.step}</button>
      <button data-testid="tuner-listen" onClick={listen}>Listen</button>
    </div>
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
  const { position, select, fill } = useFill(draft, onDraft)
  const sound = useSound(props)
  const { puzzle } = view
  if (puzzle.type !== 'lookup-fill') return null
  return <div className="ch-stack">
    <div className="ch-nine">{puzzle.groups.map((group, i) => <div key={i} className="ch-slot">
      <button data-testid={`slot-${i + 1}`} aria-pressed={i === position} onClick={() => select(i)}>
        {draft[i] ?? '—'} <small>{symbols(group)}</small>
      </button>
      <button data-testid={`beep-play-${i + 1}`} aria-label={`Play signal ${i + 1}`}
        onClick={() => { select(i); sound.play(group) }}>▶</button>
    </div>)}</div>
    <div className="ch-beep-table">{puzzle.table.map(row => <div key={row.value} className="ch-piece">
      <button data-testid={`table-row-${row.value}`} onClick={() => fill(row.value)}>{row.value} · {symbols(row.pattern)}</button>
      <button aria-label={`Play pattern ${row.value}`} onClick={() => sound.play(row.pattern)}>▶</button>
    </div>)}</div>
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
  sort: Sort, 'pin-deduction': Pin, 'evidence-filter': EvidenceFilter, 'graph-route': Route,
  sequence: Sequence, 'dial-lock': Dials, tuner: Tuner, 'lookup-fill': Lookup, 'grid-cipher': Grid,
}
export function Widgets(props: InputProps) {
  const Widget = widgets[props.view.puzzle.type]
  return <Widget {...props} view={{ ...props.view, puzzle: props.view.puzzle as PublicWidgetPuzzle }} />
}
