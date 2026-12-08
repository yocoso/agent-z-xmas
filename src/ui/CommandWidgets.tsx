/**
 * Chapter 8 puzzle widgets: the talk with NAVIGATOR (8.1) and the folded Compass key (8.2). They draw what the
 * engine says (stage, context.talk, the draft's cube) and send drafts and events back; no checking or replies here.
 */
import type { CubeKeyPuzzle, CubeSide, NegotiationPuzzle } from '../contracts/chapter'
import type { Drafts, PublicPuzzle, PuzzleWidgetProps } from '../contracts/view'
import { Avatar } from './Avatar'

type Base = Omit<PuzzleWidgetProps, 'view'> & { view: PuzzleWidgetProps['view'] }

export function Negotiation({ view, onEvent }: Base) {
  const puzzle = view.puzzle as PublicPuzzle<NegotiationPuzzle>
  const talk = view.context.talk!
  const done = view.context.stage === 'done'
  const group = (kind: 'ask' | 'offer' | 'end', title: string) => <section className={`ch-talk-group ch-talk-${kind}`}>
    <h3>{title}</h3>
    <div className="ch-talk-cards">
      {puzzle.cards.filter(c => c.kind === kind).map(c => <button key={c.id} type="button" className="ch-talk-card" data-testid={`card-${c.id}`}
        disabled={done || talk.asking} aria-pressed={talk.played.includes(c.id)} onClick={() => onEvent(`p.${puzzle.id}.card:${c.id}`)}>{c.label}</button>)}
    </div>
  </section>
  const notes = puzzle.cards.filter(c => c.note && talk.played.includes(c.id)).map(c => c.note!)
  return <div className="ch-stack ch-talk">
    <article className="ch-talk-offer" aria-label="NAVIGATOR's offer">
      <h3><Avatar speaker="NAVIGATOR" /> NAVIGATOR's offer</h3>
      <p><b>Wants:</b> {puzzle.offer.wants}</p>
      <p><b>Gives:</b> {puzzle.offer.gives}</p>
    </article>
    {talk.asking && <p className="ch-ev-help">Answer NOVA's question first.</p>}
    {group('ask', 'Ask')}
    {group('offer', 'Offer')}
    {group('end', 'Finish')}
    <section className="ch-talk-board" aria-label="Talk board" data-testid="talk-board">
      <div><h3>What we learned</h3>
        {talk.learned.length || notes.length ? <ul>{talk.learned.map(l => <li key={l.id}><b>{l.title}:</b> {l.text}</li>)}{notes.map(n => <li key={n}>{n}</li>)}</ul> : <p className="ch-talk-none">Nothing yet.</p>}</div>
      <div><h3>What we gave</h3>
        {talk.given.length ? <ul>{talk.given.map(g => <li key={g}>{g}</li>)}</ul> : <p className="ch-talk-none">Nothing.</p>}</div>
      <div><h3>Questions</h3>
        <ul>{puzzle.questions.map(q => <li key={q.id}><b>{q.label}</b><br />{talk.answers[q.id] ?? <span className="ch-talk-none">Not asked yet</span>}</li>)}</ul></div>
    </section>
  </div>
}

const FACE_CLASS: Record<string, string> = { EARTH: 'earth', TIME: 'time', LIFE: 'life', SUN: 'sun', MOON: 'moon', STAR: 'star' }
function Face({ id }: { id: string }) {
  return <span className={`ch-cube-face ch-face-${FACE_CLASS[id] ?? 'plain'}`}>{id}</span>
}

/** A cube seen from above, the front and the right. */
function Cube({ top, front, right, big = false }: { top: string; front: string; right: string; big?: boolean }) {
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
  return <div className="ch-stack ch-key">
    {net}
    {stage === 'pairs' && <section className="ch-key-pairs" aria-label="Opposite faces">
      <p className="ch-ev-help">Tap two faces that end up opposite each other.</p>
      <ul>{draft.pairs.map(([a, b], i) => <li key={`${a}-${b}`}><Face id={a} /> ↔ <Face id={b} />
        <button type="button" className="ch-key-remove" data-testid={`unpair-${i}`} aria-label={`Undo ${a} and ${b}`}
          onClick={() => onDraft({ ...draft, pairs: draft.pairs.filter((_, k) => k !== i) })}>×</button></li>)}</ul>
    </section>}
    {stage === 'views' && <section className="ch-key-views" aria-label="Which cubes can this key make?">
      <p className="ch-ev-help">Pick every cube this key can make.</p>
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
