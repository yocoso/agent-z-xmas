/**
 * Chapter 8 puzzle widgets: the talk with NAVIGATOR (8.1) and the folded Compass key (8.2). They draw what the
 * engine says (stage, context.talk, the draft's cube) and send drafts and events back; no checking or replies here.
 */
import type { CubeKeyPuzzle, CubeSide, NegotiationPuzzle } from '../contracts/chapter'
import type { Drafts, PublicPuzzle, PuzzleWidgetProps } from '../contracts/view'
import { Avatar } from './Avatar'

type Base = Omit<PuzzleWidgetProps, 'view'> & { view: PuzzleWidgetProps['view'] }

export function Negotiation({ view, onDraft, onEvent }: Base) {
  const puzzle = view.puzzle as PublicPuzzle<NegotiationPuzzle>
  const talk = view.context.talk!
  const draft = view.draft as Drafts['negotiation']
  const done = view.context.stage === 'done'
  if (talk.briefing) return null
  const cards = (kind: 'ask' | 'offer' | 'end') => puzzle.cards.filter(c => c.kind === kind)
  const notes = puzzle.cards.filter(c => c.note && talk.played.includes(c.id)).map(c => c.note!)
  const offer = <article className="ch-talk-offer" aria-label="NAVIGATOR's offer">
    <h3><Avatar speaker="NAVIGATOR" /> NAVIGATOR's offer</h3>
    <p><b>Wants:</b> {puzzle.offer.wants}</p>
    <p><b>Gives:</b> {puzzle.offer.gives}</p>
  </article>

  // Step 1: the questions
  if (talk.step === 'ask') return <div className="ch-stack ch-talk">
    {offer}
    <section className="ch-talk-group ch-talk-ask">
      <h3>Ask</h3>
      <div className="ch-talk-cards">
        {cards('ask').map(c => <button key={c.id} type="button" className="ch-talk-card" data-testid={`card-${c.id}`}
          aria-pressed={talk.played.includes(c.id)} onClick={() => onEvent(`p.${puzzle.id}.card:${c.id}`)}>{c.label}</button>)}
      </div>
    </section>
  </div>

  // Step 2: what NAVIGATOR said, then pick one offer (Confirm is the bottom button)
  if (talk.step === 'offer') return <div className="ch-stack ch-talk">
    {offer}
    <section className="ch-talk-board" aria-label="What NAVIGATOR told us" data-testid="ask-summary">
      <div><h3>What NAVIGATOR told us</h3>
        <ul>{cards('ask').map(c => {
          const answer = c.answers ? talk.answers[c.answers] : talk.learned.find(l => l.id === c.learn)?.text
          return <li key={c.id}><b>{c.label}</b><br />{answer ?? <span className="ch-talk-none">No answer</span>}</li>
        })}</ul></div>
    </section>
    <section className="ch-talk-group ch-talk-offer-pick">
      <h3>Offer</h3>
      <p className="ch-ev-help">Pick one, then press Confirm offer. You can only offer once.</p>
      <div className="ch-talk-cards">
        {cards('offer').map(c => <button key={c.id} type="button" className="ch-talk-card" data-testid={`card-${c.id}`}
          aria-pressed={draft.pick === c.id} onClick={() => onDraft({ ...draft, pick: c.id })}>{c.label}</button>)}
      </div>
    </section>
  </div>

  // Step 3: the board and the end card
  return <div className="ch-stack ch-talk">
    <section className="ch-talk-board" aria-label="Talk board" data-testid="talk-board">
      <div><h3>What we learned</h3>
        {talk.learned.length || notes.length ? <ul>{talk.learned.map(l => <li key={l.id}><b>{l.title}:</b> {l.text}</li>)}{notes.map(n => <li key={n}>{n}</li>)}</ul> : <p className="ch-talk-none">Nothing yet.</p>}</div>
      <div><h3>What we gave</h3>
        {talk.given.length ? <ul>{talk.given.map(g => <li key={g}>{g}</li>)}</ul> : <p className="ch-talk-none">Nothing.</p>}</div>
      <div><h3>Questions</h3>
        <ul>{puzzle.questions.map(q => <li key={q.id}><b>{q.label}</b><br />{talk.answers[q.id] ?? <span className="ch-talk-none">Not asked yet</span>}</li>)}</ul></div>
    </section>
    <section className="ch-talk-group ch-talk-end">
      <h3>Finish</h3>
      <div className="ch-talk-cards">
        {cards('end').map(c => <button key={c.id} type="button" className="ch-talk-card" data-testid={`card-${c.id}`}
          disabled={done} onClick={() => onEvent(`p.${puzzle.id}.card:${c.id}`)}>{c.label}</button>)}
      </div>
    </section>
  </div>
}

const FACE_CLASS: Record<string, string> = { EARTH: 'earth', TIME: 'time', LIFE: 'life', SUN: 'sun', MOON: 'moon', STAR: 'star' }
const FACE_ICONS: Record<string, string> = {
  EARTH: 'M8 2 3 6l1 6 4 2 4-2 1-6-5-4Zm0 0v12M3 6l5 2 5-2',
  TIME: 'M8 1 4 6v5l4 4 4-4V6L8 1Zm0 0v14M4 6l4 2 4-2',
  LIFE: 'M10 1 4 4 2 10l4 5 6-3 2-6-4-5Zm0 0L6 15M4 4l8 8',
  SUN: 'M8 1v2m0 10v2M1 8h2m10 0h2M3 3l1.5 1.5m7 7L13 13m0-10-1.5 1.5m-7 7L3 13m5-9a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
  MOON: 'M11 2a6 6 0 1 0 3 9 6 6 0 0 1-3-9Z',
  STAR: 'm8 1 1.8 4.4 4.7.4-3.6 3.1 1.1 4.7L8 11.2l-4 2.4 1.1-4.7-3.6-3.1 4.7-.4L8 1Z',
}

export function Face({ id }: { id: string }) {
  return <span className={`ch-cube-face ch-face-${FACE_CLASS[id] ?? 'plain'}`}>
    {FACE_ICONS[id] && <svg className="ch-face-icon" viewBox="0 0 16 16" aria-hidden="true">
      <path d={FACE_ICONS[id]} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>}
    <span>{id}</span>
  </span>
}

/** A cube seen from above, the front and the right. */
export function Cube({ top, front, right, big = false }: { top: string; front: string; right: string; big?: boolean }) {
  return <div className={big ? 'ch-cube ch-cube-big' : 'ch-cube'} role="img" aria-label={`Cube: ${top} on top, ${front} in front, ${right} on the right`}>
    <div className="ch-cube-body">
      <div className="ch-cube-side ch-cube-front"><Face id={front} /></div>
      <div className="ch-cube-side ch-cube-right"><Face id={right} /></div>
      <div className="ch-cube-side ch-cube-top"><Face id={top} /></div>
    </div>
  </div>
}

export function CubeKey({ view, onDraft, onEvent }: Base) {
  const puzzle = view.puzzle as PublicPuzzle<CubeKeyPuzzle>
  const draft = view.draft as Drafts['cube-key']
  const stage = view.context.stage
  const paired = new Set(draft.pairs.flat())
  const tap = (face: string) => {
    if (stage !== 'pairs' || paired.has(face)) return
    if (!draft.pick) return onDraft({ ...draft, pick: face })
    if (draft.pick === face) return onDraft({ ...draft, pick: null })
    onDraft({ ...draft, pick: null, pairs: [...draft.pairs, [draft.pick, face]] })
  }
  const net = <div className="ch-net" role="group" aria-label="The key, opened out flat">
    {puzzle.net.map((row, r) => row.map((face, c) => face
      ? <button key={`${r}-${c}`} type="button" className={stage === 'pairs' && paired.has(face) ? 'ch-net-cell ch-net-paired' : 'ch-net-cell'} data-testid={`face-${face}`} disabled={stage !== 'pairs' || paired.has(face)}
          aria-pressed={draft.pick === face} onClick={() => tap(face)}><Face id={face} /></button>
      : <span key={`${r}-${c}`} className="ch-net-gap" aria-hidden="true" />))}
  </div>
  const sides = (c: Record<CubeSide, string>) => ({ top: c.top, front: c.front, right: c.right })
  const isExample = ([a, b]: string[]) => Boolean(puzzle.example?.includes(a) && puzzle.example.includes(b))
  const step = (n: number, text: string) => <p className="ch-key-step" data-testid="key-step"><b>Step {n} of 3:</b> {text}</p>
  const needed = puzzle.net.flat().filter(Boolean).length / 2
  return <div className="ch-stack ch-key">
    {stage === 'pairs' && step(1, 'Find the faces that end up opposite each other.')}
    {stage === 'views' && step(2, 'Which cubes can this key make?')}
    {(stage === 'turn' || stage === 'done') && step(3, 'Turn the key the right way.')}
    {net}
    {stage === 'pairs' && <section className="ch-key-pairs" aria-label="Opposite faces">
      <p className="ch-ev-help">{draft.pick ? <>Now tap the face across from <b>{draft.pick}</b>.</> : 'Tap a face, then tap the face across from it.'}</p>
      <h3>Your pairs ({draft.pairs.length} of {needed})</h3>
      <ul>{draft.pairs.map(([a, b], i) => <li key={`${a}-${b}`}><Face id={a} /> ↔ <Face id={b} />
        {isExample([a, b])
          ? <span className="ch-key-example" data-testid="example-pair">Example</span>
          : <button type="button" className="ch-key-remove" data-testid={`unpair-${i}`} aria-label={`Undo ${a} and ${b}`}
            onClick={() => onDraft({ ...draft, pairs: draft.pairs.filter((_, k) => k !== i) })}>×</button>}</li>)}</ul>
    </section>}
    {stage === 'views' && <section className="ch-key-views" aria-label="Which cubes can this key make?">
      <p className="ch-ev-help">Each picture shows the top, the front and the right side. Pick every cube this key can make.</p>
      <div className="ch-key-view-grid">
        {puzzle.views.map(v => <button key={v.id} type="button" className="ch-key-view" data-testid={`view-${v.id}`} aria-pressed={draft.views.includes(v.id)}
          onClick={() => onDraft({ ...draft, views: draft.views.includes(v.id) ? draft.views.filter(x => x !== v.id) : [...draft.views, v.id] })}>
          <b>{v.id.toUpperCase()}</b><Cube top={v.top} front={v.front} right={v.right} /></button>)}
      </div>
    </section>}
    {(stage === 'turn' || stage === 'done') && <section className="ch-key-turn" aria-label="Turn the key">
      <p className="ch-key-target">The Compass wants: <Face id={puzzle.target.top} /> on top, <Face id={puzzle.target.front} /> at the front.</p>
      <Cube {...sides(draft.cube)} big />
      {stage === 'turn' && <div className="ch-key-moves" role="group" aria-label="Turn the cube">
        <button type="button" data-testid="roll-up" onClick={() => onEvent(`p.${puzzle.id}.roll:up`)}>Roll up ↑</button>
        <button type="button" data-testid="roll-down" onClick={() => onEvent(`p.${puzzle.id}.roll:down`)}>Roll down ↓</button>
        <button type="button" data-testid="roll-left" onClick={() => onEvent(`p.${puzzle.id}.roll:left`)}>← Turn left</button>
        <button type="button" data-testid="roll-right" onClick={() => onEvent(`p.${puzzle.id}.roll:right`)}>Turn right →</button>
      </div>}
    </section>}
  </div>
}
