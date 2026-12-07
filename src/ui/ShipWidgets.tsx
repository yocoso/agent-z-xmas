/**
 * Chapter 3 puzzle widgets: the clue lock on the Star Compass (3.1: dials, deck, boarding card) and the signal map
 * on the relay station (3.2: card, NOVA's guess, checking NAVIGATOR's log, tracing the lines, NOVA's settings).
 * They draw what the engine says (clue marks, traced lines) and send drafts and events back; no answer checking here.
 */
import type { ClueLockPuzzle, SignalMapPuzzle } from '../contracts/chapter'
import type { Drafts, PublicPuzzle, PuzzleWidgetProps } from '../contracts/view'
import { useDrop } from './ArchiveWidgets'
import relayCardArt from '../assets/ch03/relaycard.webp'

type Base = Omit<PuzzleWidgetProps, 'view'> & { view: PuzzleWidgetProps['view'] }

// ---------- 3.1 clue lock ----------

export function ClueLock({ view, onDraft }: Base) {
  const puzzle = view.puzzle as PublicPuzzle<ClueLockPuzzle>
  const draft = view.draft as Drafts['clue-lock']
  const { stage, clueMarks, rejected } = view.context

  if (stage === 'deck') return <div className="ch-stack ch-decks">
    <p className="ch-cabin-number" aria-label={`Cabin ${draft.code}`}>Cabin <strong>{draft.code}</strong></p>
    <p className="ch-ev-help">Which deck is the cabin on? Tap it on the ship, then press This deck.</p>
    <div className="ch-ship-side" role="group" aria-label="Decks">
      {puzzle.decks.map(n => <button key={n} type="button" data-testid={`deck-${n}`} aria-pressed={draft.deck === n}
        className={`ch-deck${draft.deck === n ? ' ch-deck-on' : ''}${rejected && draft.deck === n ? ' ch-deck-wrong' : ''}`}
        onClick={() => onDraft({ ...draft, deck: n })}>Deck {n}</button>)}
      <span className="ch-ship-hull" aria-hidden="true" />
    </div>
  </div>

  if (stage === 'board') return <div className="ch-stack ch-board">
    <article className="ch-task-card">
      <h3>Mission card</h3>
      <p className="ch-task">{puzzle.board.task}</p>
      <ul>{puzzle.board.tips.map(t => <li key={t}>{t}</li>)}</ul>
    </article>
    <p className="ch-grownup-note">For grown-ups: press the button below when you are all in the cabin.</p>
  </div>

  const set = (i: number, step: number) => {
    const digits = [...draft.code].map(Number)
    digits[i] = (digits[i] + step + 10) % 10
    onDraft({ ...draft, code: digits.join('') })
  }
  return <div className="ch-stack ch-clue">
    <p className="ch-compass-screen" role="status">{puzzle.screen}</p>
    <ol className="ch-clues" aria-label="Clues">
      {puzzle.clues.map((c, i) => {
        const mark = clueMarks?.[i]
        return <li key={c.text} className={mark === undefined ? undefined : mark ? 'ch-clue-ok' : 'ch-clue-no'}>
          <span className="ch-clue-n">Clue {i + 1}</span>{c.text}
          {mark !== undefined && <strong className="ch-clue-mark" aria-label={mark ? 'fits' : 'does not fit'}>{mark ? '✓' : '✗'}</strong>}
        </li>
      })}
    </ol>
    <div className={`ch-clue-dials${rejected ? ' ch-clue-dials-wrong' : ''}`} role="group" aria-label="Dials">
      {[...draft.code].map((d, i) => <div key={i} className="ch-clue-dial">
        <button type="button" data-testid={`dial-${i}-up`} aria-label={`Dial ${i + 1} up`} onClick={() => set(i, 1)}>▲</button>
        <strong aria-live="polite">{d}</strong>
        <button type="button" data-testid={`dial-${i}-down`} aria-label={`Dial ${i + 1} down`} onClick={() => set(i, -1)}>▼</button>
      </div>)}
    </div>
  </div>
}

// ---------- 3.2 signal map ----------

const ARROWS: Record<string, string> = { '1,0': '→', '1,1': '↗', '1,-1': '↘', '-1,0': '←', '0,1': '↑', '0,-1': '↓', '-1,1': '↖', '-1,-1': '↙' }
const arrow = ([dx, dy]: [number, number]) => ARROWS[`${dx},${dy}`] ?? '?'
const COLORS = ['#ffb347', '#7fd3ff', '#c99bff']

function ShipIcon() {
  return <svg viewBox="0 0 24 24" className="ch-map-ship" aria-hidden="true"><path d="M3 14h18l-3 5H6z" fill="currentColor" /><path d="M7 14V9h8l3 5" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M10 9V6h3v3" fill="currentColor" /></svg>
}
function LighthouseIcon() {
  return <svg viewBox="0 0 24 24" className="ch-map-lighthouse" aria-hidden="true"><path d="M9 21l1.5-12h3L15 21z" fill="currentColor" /><path d="M9.5 9h5V6l-2.5-2-2.5 2z" fill="#ffd36b" /><path d="M5 7l3 1M19 7l-3 1" stroke="#ffd36b" strokeWidth="1.4" /></svg>
}

export function SignalMap({ view, onDraft, onEvent }: Base) {
  const puzzle = view.puzzle as PublicPuzzle<SignalMapPuzzle>
  const draft = view.draft as Drafts['signal-map']
  const stage = view.context.stage
  const map = view.context.signalMap!
  const drop = useDrop<string>(() => onEvent(`p.${puzzle.id}.insert`))

  if (stage === 'connect') return <div className="ch-stack ch-relay">
    <div className="ch-relay-screen" data-drop="slot">
      <p>RELAY STATION</p><strong>INSERT CARD</strong>
      <span className={`ch-relay-slot${drop.over === 'slot' ? ' ch-relay-slot-on' : ''}`} aria-hidden="true" />
    </div>
    <button type="button" className="ch-relay-card" data-testid="use-card" {...drop.handlers('card', 'Relay card')}
      onClick={() => { if (!drop.consumeDrag()) onEvent(`p.${puzzle.id}.insert`) }}>
      <img src={relayCardArt} alt="" draggable={false} />
      <strong>Relay card</strong><small>Drag it onto the screen, or tap to use it</small>
    </button>
    {drop.layer}
  </div>

  const signal = (id: string) => puzzle.signals.find(s => s.id === id)!
  const color = (id: string) => COLORS[puzzle.signals.findIndex(s => s.id === id) % COLORS.length]
  const current = map.current ? signal(map.current) : null
  const placedOk = current && map.traces.some(t => t.signal === current.id && t.kind === 'trace')

  function tapCell(x: number, y: number) {
    if (stage === 'verify' && x === puzzle.lighthouse[0] && y === puzzle.lighthouse[1]) return onDraft({ ...draft, lighthouse: true })
    if (stage !== 'trace' || !current) return
    const point = puzzle.coast.find(c => c.x === x && c.y === y)
    // Once the ship is in the right place, a coast point is the answer; otherwise any tap moves the ship
    if (point && placedOk) return onDraft({ ...draft, picked: { ...draft.picked, [current.id]: point.id } })
    if (!point) onDraft({ ...draft, placed: { ...draft.placed, [current.id]: [x, y] } })
  }

  const hitColors = new Map(map.traces.filter(t => t.hit !== null).map(t => [t.hit, color(t.signal)]))
  const misses = new Set(map.traces.filter(t => t.hit === null).map(t => { const last = t.cells.at(-1) ?? t.from; return `${last[0]},${last[1]}` }))
  const rows = Array.from({ length: puzzle.size }, (_, i) => puzzle.size - 1 - i)
  const cols = Array.from({ length: puzzle.size }, (_, i) => i)

  const prompt = stage === 'guess' ? "NOVA's guess: the ship stayed here. Tap each signal to draw its line."
    : stage === 'verify' ? (draft.lighthouse ? "Now compare: where does NAVIGATOR's log put the ship at 22:00?" : 'Find the lighthouse on the map and tap it.')
    : stage === 'trace' && current ? (placedOk ? `Follow the ${current.time} line. Tap the coast point it reaches.` : `${current.time} signal: tap where the ship was at ${current.time}.`)
    : stage === 'settings' ? 'All three found. Now choose what NOVA may do on its own.' : ''

  return <div className="ch-stack ch-signal">
    <div className="ch-signal-chips" role="group" aria-label="Signals">
      {puzzle.signals.map(s => {
        const drawn = stage === 'guess' && draft.guessed.includes(s.id)
        const found = map.found.includes(s.id)
        const now = map.current === s.id
        return <button key={s.id} type="button" data-testid={`signal-${s.id}`} style={{ ['--sig' as string]: color(s.id) }}
          className={`ch-signal-chip${now ? ' ch-signal-now' : ''}${found ? ' ch-signal-found' : ''}`}
          disabled={stage !== 'guess' || drawn} aria-pressed={drawn || found}
          onClick={() => onDraft({ ...draft, guessed: [...draft.guessed, s.id] })}>
          <strong>{s.time}</strong><span aria-label={`from the ${arrow(s.dir)}`}>{arrow(s.dir)}</span>
          {found && <em>{draft.picked[s.id]}</em>}
        </button>
      })}
    </div>
    {prompt && <p className="ch-ev-help ch-signal-prompt">{prompt}</p>}

    <div className="ch-map" role="grid" aria-label="Map" style={{ ['--n' as string]: puzzle.size }}>
      <div className="ch-map-plot">
        {rows.map(y => <div key={y} role="row" className="ch-map-row">
          <span className="ch-map-axis" aria-hidden="true">{y}</span>
          {cols.map(x => {
            const point = puzzle.coast.find(c => c.x === x && c.y === y)
            const light = x === puzzle.lighthouse[0] && y === puzzle.lighthouse[1]
            const ship = map.ship && map.ship[0] === x && map.ship[1] === y
            const hit = point && hitColors.get(point.id)
            return <button key={x} type="button" role="gridcell" data-testid={point ? `point-${point.id}` : light ? 'lighthouse' : `cell-${x}-${y}`}
              aria-label={point ? `Coast point ${point.id}` : light ? 'Lighthouse' : ship ? `Ship at ${x}, ${y}` : `${x}, ${y}`}
              className={`ch-map-cell${point ? ' ch-map-point' : ''}${hit ? ' ch-map-hit' : ''}${light && draft.lighthouse ? ' ch-map-light-on' : ''}${light && ship ? ' ch-map-shared' : ''}`}
              style={hit ? { ['--sig' as string]: hit } : undefined}
              onClick={() => tapCell(x, y)}>
              {!point && !light && !ship && misses.has(`${x},${y}`) && <b className="ch-map-miss" aria-hidden="true">✗</b>}
              {point && <strong>{point.id}</strong>}
              {light && <LighthouseIcon />}
              {ship && <ShipIcon />}
            </button>
          })}
        </div>)}
        <svg className="ch-map-traces" viewBox={`0 0 ${puzzle.size} ${puzzle.size}`} aria-hidden="true">
          {map.traces.filter(trace => trace.cells.length).map(trace => {
            const points = [trace.from, ...trace.cells].map(([x, y]) => `${x + .5},${puzzle.size - y - .5}`).join(' ')
            return <polyline key={trace.signal} points={points} stroke={color(trace.signal)}
              strokeDasharray={trace.kind === 'guess' ? '4 5' : undefined} vectorEffect="non-scaling-stroke" />
          })}
        </svg>
      </div>
      <div className="ch-map-row ch-map-xaxis" aria-hidden="true"><span className="ch-map-axis" />{cols.map(x => <span key={x}>{x}</span>)}</div>
    </div>
    <p className="ch-map-legend"><span><i className="ch-legend-point" /> Places on the coast</span><span><LighthouseIcon /> Lighthouse</span></p>

    {(map.log || map.program) && <div className="ch-signal-cards">
      {map.log && <article className="ch-signal-card ch-signal-log"><h3>NAVIGATOR's ship log</h3>
        <ul>{puzzle.signals.map(s => <li key={s.id}><strong>{s.time}</strong> ({map.log![s.id].join(', ')})</li>)}</ul></article>}
      {map.program && <article className="ch-signal-card ch-signal-program"><h3>Last night's daily program</h3>
        <ul>{map.program.map(l => <li key={l}>{l}</li>)}</ul></article>}
    </div>}

    {stage === 'verify' && <div className="ch-guess-options" role="group" aria-label={puzzle.verify.question}>
      <h3>{puzzle.verify.question}</h3>
      {puzzle.verify.options.map(o => <button key={o.id} type="button" data-testid={`verify-${o.id}`} aria-pressed={draft.verify === o.id}
        disabled={!draft.lighthouse} onClick={() => onDraft({ ...draft, verify: o.id })}>{o.label}</button>)}
    </div>}

    {stage === 'settings' && <div className="ch-settings" role="group" aria-label="NOVA's settings">
      {puzzle.settings.map(x => {
        const on = draft.settings[x.id] ?? false
        return <label key={x.id} className={`ch-setting${on ? ' ch-setting-on' : ''}`}>
          <input type="checkbox" role="switch" data-testid={`setting-${x.id}`} checked={on}
            onChange={e => onDraft({ ...draft, settings: { ...draft.settings, [x.id]: e.target.checked } })} />
          <span className="ch-setting-text"><strong>{x.label}</strong><small>{on ? `On: ${x.on}` : `Off: ${x.off}`}</small></span>
        </label>
      })}
    </div>}
  </div>
}
