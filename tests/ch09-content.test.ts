/**
 * Chapter 9 content proofs: every reference resolves; 9.1 has exactly one picture that works (only in Dr. Orion's
 * order, and the same picture turned or flipped as a whole), checked by trying every order and pose; 9.2's wrong
 * answers are all listed with every card that proves them, checked by trying every answer with every card; every
 * approved line is in the game.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import raw from '../content/ch09/chapter.json'
import ch01 from '../content/ch01/chapter.json'
import ch02 from '../content/ch02/chapter.json'
import ch05 from '../content/ch05/chapter.json'
import ch06 from '../content/ch06/chapter.json'
import ch08 from '../content/ch08/chapter.json'
import registry from '../content/assets.json'
import type { CallerCheckPuzzle, Chapter, Condition, LayerPose, LayerStackPuzzle, Puzzle, TextComparePuzzle } from '../src/contracts/chapter'
import { check, movePose, poseCells, stackLines, stackMisses, stackPicture, stackTarget } from '../src/engine/puzzles'

const ch = raw as unknown as Chapter
const puzzle = <T extends Puzzle>(id: string) => ch.puzzles.find(p => p.id === id) as T
const ids = (xs: { id: string }[]) => xs.map(x => x.id)
const hotspots = ch.scenes.flatMap(s => s.hotspots)

function refs(c: Condition | undefined, out: { puzzles: string[]; evidence: string[]; items: string[] }) {
  if (!c) return out
  if ('solved' in c) out.puzzles.push(c.solved)
  if ('notSolved' in c) out.puzzles.push(c.notSolved)
  if ('hasEvidence' in c) out.evidence.push(c.hasEvidence)
  if ('lacksEvidence' in c) out.evidence.push(c.lacksEvidence)
  if ('hasItem' in c) out.items.push(c.hasItem)
  if ('lacksItem' in c) out.items.push(c.lacksItem)
  if ('all' in c) c.all.forEach(x => refs(x, out))
  if ('any' in c) c.any.forEach(x => refs(x, out))
  return out
}

describe('chapter 9 content: references', () => {
  it('has unique ids', () => {
    const lines = [...ch.beats.flatMap(b => b.lines), ...ch.nextSteps.map(n => n.line)]
    for (const list of [ch.puzzles, ch.evidence, ch.items, ch.beats, hotspots, lines, ch.scenes]) expect(new Set(ids(list)).size).toBe(list.length)
  })

  it('gives every puzzle three hints, a goal, a recap, an entry, an opening and a solved beat', () => {
    for (const p of ch.puzzles) {
      expect(p.hints, p.id).toHaveLength(3)
      for (const h of Object.values(p.stageHints ?? {})) expect(h).toHaveLength(3)
      expect(p.goal, p.id).toBeTruthy()
      expect(p.recap, p.id).toBeTruthy()
      if ('hotspot' in p.entry) expect(ids(hotspots)).toContain(p.entry.hotspot)
      else if ('item' in p.entry) expect(JSON.stringify(ch.items.find(i => i.id === (p.entry as { item: string }).item)?.opens)).toContain(`"${p.id}"`)
      else expect(ids(ch.puzzles)).toContain(p.entry.after)
      expect(ch.beats.some(b => b.event === `puzzle.open:${p.id}`), p.id).toBe(true)
      expect(ch.beats.some(b => b.event === `puzzle.solved:${p.id}`), p.id).toBe(true)
    }
    // Each step's hints match a step the engine has
    expect(puzzle('9.1').stageHints).toBeUndefined()
    expect(puzzle('9.2').stageHints).toBeUndefined()
  })

  it('resolves every puzzle, evidence and item reference', () => {
    const out = { puzzles: [] as string[], evidence: [...(ch.start?.evidence ?? []), ...(ch.ending.reward?.evidence ?? [])], items: [...(ch.start?.items ?? [])] }
    for (const p of ch.puzzles) { refs(p.requires, out); out.evidence.push(...(p.reward.evidence ?? [])) }
    for (const h of hotspots) for (const st of h.states) { refs(st.when, out); if (st.puzzle) out.puzzles.push(st.puzzle) }
    for (const i of ch.items) {
      for (const o of i.opens ? (Array.isArray(i.opens) ? i.opens : [i.opens]) : []) { out.puzzles.push(o.puzzle); refs(o.when, out) }
      for (const st of i.states ?? []) refs(st.when, out)
    }
    for (const b of ch.beats) refs(b.when, out)
    for (const n of ch.nextSteps) refs(n.when, out)
    out.evidence.push(...ch.ending.keyEvidence)
    expect(out.puzzles.filter(x => !ids(ch.puzzles).includes(x))).toEqual([])
    expect(out.evidence.filter(x => !ids(ch.evidence).includes(x))).toEqual([])
    expect(out.items.filter(x => !ids(ch.items).includes(x))).toEqual([])
  })

  it('registers every asset id the chapter uses', () => {
    const known = new Set(registry.assets.map(a => a.id))
    const used = new Set<string>()
    const walk = (v: unknown) => {
      if (Array.isArray(v)) v.forEach(walk)
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) {
        if ((k === 'asset' || k === 'art' || k === 'closeup') && typeof x === 'string') used.add(x)
        else walk(x)
      }
    }
    walk(ch)
    expect([...used].filter(a => !known.has(a))).toEqual([])
  })

  it('makes every wrong answer answer back every time', () => {
    for (const b of ch.beats.filter(x => x.priority === 'feedback')) expect(b.once, b.id).toBe(false)
    for (const reason of ['order', 'loop']) expect(ch.beats.find(b => b.event === `p.9.1.${reason}`)?.priority, reason).toBe('feedback')
    for (const reason of ['true', 'card']) expect(ch.beats.find(b => b.event === `p.9.2.${reason}`)?.priority, reason).toBe('feedback')
  })

  it('carries the earlier evidence word for word, and the 2.2 guess options', () => {
    // The latest earlier copy of each card; a card carried for the first time gets "From Chapter N." in front
    const earlier = [ch08, ch06, ch05, ch01].flatMap(c => (c as unknown as Chapter).evidence)
    const strip = (t: string) => t.replace(/^From Chapter \d+\. /, '')
    for (const id of ch.start!.evidence!) {
      const was = earlier.find(e => e.id === id)!, now = ch.evidence.find(e => e.id === id)!
      expect(now.title, id).toBe(was.title)
      if (id === 'ev.deleted') expect(now.text).toBe('From Chapter 1. Message deleted at 23:52, the night before Dr. Orion went missing.')
      else expect(strip(now.text), id).toBe(strip(was.text))
    }
    expect(ch.start!.evidence).toContain('ev.card')
    expect(ch.start!.evidence).toContain('ev.key')
    const guess = ((ch02 as unknown as Chapter).puzzles.find(p => p.id === '2.2') as TextComparePuzzle).guess.options.map(o => o.id)
    expect(ch.carry!.map(c => c.equals)).toEqual(guess)
    for (const c of ch.carry!) {
      expect(c).toMatchObject({ from: 'ch02', choice: '2.2:guess', flag: `carry:guess:${c.equals}`, fallback: false })
      expect(ch.beats.filter(b => b.event === 'chapter.end' && JSON.stringify(b.when) === JSON.stringify({ flag: c.flag }))).toHaveLength(1)
    }
  })
})

/** Every pose a layer can be in: four turns, with and without a flip. */
const POSES: LayerPose[] = [0, 1, 2, 3].flatMap(turn => [false, true].map(flip => ({ turn, flip })))

describe('chapter 9 content: 9.1 crystal layers', () => {
  const p = puzzle<LayerStackPuzzle>('9.1')
  const none: LayerPose = { turn: 0, flip: false }
  const TURNS: LayerPose[] = [0, 1, 2, 3].map(turn => ({ turn, flip: false }))
  const cells = (id: string, pose: LayerPose) => poseCells(p.layers.find(l => l.id === id)!.cells, pose, p.size)
  const stack = (order: string[], poses: LayerPose[]) => order.map((id, i) => cells(id, poses[i]))
  /** The board's border, every square with its two sides: the square loop the dotted line shows. */
  const BORDER: Record<string, string> = {}
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    if (r > 0 && r < 3 && c > 0 && c < 3) continue
    BORDER[`${r}${c}`] = [r > 0 && (c === 0 || c === 3) && 'N', c < 3 && (r === 0 || r === 3) && 'E', r < 3 && (c === 0 || c === 3) && 'S', c > 0 && (r === 0 || r === 3) && 'W'].filter(Boolean).join('')
  }
  const key = (x: Record<string, string>) => JSON.stringify(Object.entries(x).sort())
  /** The stack shows exactly the square, with no two blocks on one square. */
  const square = (layers: Record<string, string>[]) => stackPicture(layers, p.size).overlaps === 0 && key(stackLines(layers, p.size)) === key(BORDER)

  it('has three 4 × 4 layers of straight lines, corners and blocks; one page, turn only, the card on screen', () => {
    expect(p.size).toBe(4)
    expect(ids(p.layers)).toEqual(['EARTH', 'TIME', 'LIFE'])
    expect(p.solution.order).toEqual(['LIFE', 'EARTH', 'TIME'])
    expect(p.rules).toEqual(['Blocks hide anything under them.', 'Lines on top of a block still show.'])
    for (const l of p.layers) for (const [k, v] of Object.entries(l.cells)) {
      expect(k, l.id).toMatch(/^[0-3][0-3]$/)
      // No half lines: every line crosses its square or turns a corner
      expect(v, l.id).toMatch(/^(X|NE|NS|NW|ES|EW|SW)$/)
    }
    expect(p).toMatchObject({ flip: false, oneStep: true, miss: { ok: 'Every square matches the dotted line', bad: 'Squares off the dotted line' } })
    expect(p.orderClue).toEqual({ evidence: 'ev.card', found: ['EARTH', 'TIME', 'LIFE'] })
    for (const id of p.solution.order) expect(p.solution.poses[id].flip, id).toBe(false)
    expect(p.solution.poses.LIFE).toEqual(none)
  })

  it('Turn moves the picture a quarter clockwise, four times round', () => {
    const start = p.layers[0].cells
    let pose = none, shown = start
    for (let i = 0; i < 4; i++) {
      pose = movePose(pose, 'turn')
      shown = poseCells(shown, { turn: 1, flip: false }, 4)
      expect(poseCells(start, pose, 4)).toEqual(shown)
    }
    expect(pose).toEqual(none)
  })

  it('the answer makes the square loop round the edge of the board, and the dotted line is that square', () => {
    const order = p.solution.order
    const layers = stack(order, order.map(id => p.solution.poses[id]))
    expect(square(layers)).toBe(true)
    expect(Object.keys(BORDER)).toHaveLength(12)
    expect(stackPicture(layers, p.size)).toEqual({ overlaps: 0, branches: 0, blocked: 0, loose: 0, pieces: 1 })
    expect(stackTarget(p, none)).toEqual(BORDER)
    // The script's moves from the start: EARTH Turn twice; TIME Turn twice
    expect(movePose(movePose(none, 'turn'), 'turn')).toEqual(p.solution.poses.EARTH)
    expect(movePose(movePose(none, 'turn'), 'turn')).toEqual(p.solution.poses.TIME)
  })

  it("only Dr. Orion's order can make the square, even turning and flipping every layer any way", () => {
    const orders = [['LIFE', 'EARTH', 'TIME'], ['LIFE', 'TIME', 'EARTH'], ['EARTH', 'LIFE', 'TIME'], ['EARTH', 'TIME', 'LIFE'], ['TIME', 'LIFE', 'EARTH'], ['TIME', 'EARTH', 'LIFE']]
    const wins = Object.fromEntries(orders.map(order => {
      let n = 0
      for (const a of POSES) for (const b of POSES) for (const c of POSES) if (square(stack(order, [a, b, c]))) n++
      return [order.join(), n]
    }))
    expect(wins['LIFE,EARTH,TIME']).toBeGreaterThan(0)
    for (const order of orders.slice(1)) expect(wins[order.join()], order.join()).toBe(0)
  })

  it('as played (turns only): no red squares exactly when the whole stack is the answer turned as one', () => {
    const order = p.solution.order
    const wins: string[] = []
    for (const a of TURNS) for (const b of TURNS) for (const c of TURNS) {
      const poses = { LIFE: a, EARTH: b, TIME: c }
      const clean = stackMisses(p, poses, 3).length === 0
      expect(clean, JSON.stringify(poses)).toBe(square(stack(order, [a, b, c])))
      if (clean) wins.push([a, b, c].map(x => x.turn).join())
    }
    // The answer (LIFE 0, EARTH 2, TIME 2) and the same stack turned once, twice and three times more
    expect(wins.sort()).toEqual(['0,2,2', '1,3,3', '2,0,0', '3,1,1'])
  })

  it('no false finish: every wrong turn leaves at least 3 red squares, and the start leaves 8', () => {
    for (const a of TURNS) for (const b of TURNS) for (const c of TURNS) {
      const n = stackMisses(p, { LIFE: a, EARTH: b, TIME: c }, 3).length
      if (n) expect(n, JSON.stringify([a.turn, b.turn, c.turn])).toBeGreaterThanOrEqual(3)
    }
    expect(stackMisses(p, { LIFE: none, EARTH: none, TIME: none }, 3)).toHaveLength(8)
  })
})

describe('chapter 9 content: 9.2 which answer the records prove false', () => {
  const p = puzzle<CallerCheckPuzzle>('9.2')
  const cards = ch.start!.evidence!
  const proofs = (question: string, caller: string) => p.solution.proofs.find(x => x.question === question && x.caller === caller)?.evidence ?? []

  it('lists exactly these false answers and cards: Caller 1 on December 18 and on the last night', () => {
    expect(p.solution).toEqual({ real: 'caller2', proofs: [
      { question: 'dec18', caller: 'caller1', evidence: ['ev.doorlog', 'ev.calendar', 'ev.power', 'ev.air'] },
      { question: 'message', caller: 'caller1', evidence: ['ev.deleted', 'ev.note'] }] })
    // Every proof card is in the journal from the start; the real caller has no false answer
    for (const x of p.solution.proofs) for (const e of x.evidence) expect(cards, e).toContain(e)
    expect(p.solution.proofs.some(x => x.caller === p.solution.real)).toBe(false)
  })

  it('Check passes for exactly the listed answer and card pairs, tried with every answer and every card', () => {
    let passes = 0
    for (const q of p.questions) for (const c of p.callers) for (const card of cards) {
      const r = check(p, { asked: p.questions.map(x => x.id), answer: { question: q.id, caller: c.id }, card }, 'prove')
      const listed = proofs(q.id, c.id)
      expect(r, `${q.id} ${c.id} ${card}`).toEqual(listed.includes(card) ? { ok: true } : { ok: false, reason: listed.length ? 'card' : 'true' })
      if (r.ok) passes++
    }
    expect(passes).toBe(6)
  })

  it('the cards say what the proofs need', () => {
    const text = (id: string) => ch.evidence.find(e => e.id === id)!.text
    const reply = (q: string, c: string) => p.questions.find(x => x.id === q)!.replies[c]
    // December 18: Caller 1 says nobody goes into DEEP STAR; the cards show someone did, at 07:00, and it is kept running for one person
    expect(reply('dec18', 'caller1')).toMatch(/Nobody goes down there/)
    expect(text('ev.doorlog')).toMatch(/December 18, 07:00: someone went down into DEEP STAR/)
    expect(text('ev.calendar')).toMatch(/December 18 is circled: "DS 07:00"/)
    expect(text('ev.power')).toMatch(/power is still on/)
    expect(text('ev.air')).toMatch(/one person/)
    // The changed record agrees with Caller 1, so it proves nothing
    expect(text('ev.deepstar')).toMatch(/shut down in 2024/)
    expect(reply('dec18', 'caller1')).toMatch(/shut down in 2024/)
    expect(proofs('dec18', 'caller1')).not.toContain('ev.deepstar')
    // The last night: Caller 1 says no message; the project log and the note show one was written
    expect(reply('message', 'caller1')).toMatch(/didn't write any messages/)
    expect(text('ev.deleted')).toMatch(/Message deleted at 23:52/)
    const note = (ch01 as unknown as Chapter).evidence.find(e => e.id === 'ev.note')!.text.replace(/ — O\.$/, '').toLowerCase()
    expect(reply('message', 'caller2').toLowerCase()).toContain(note.replace(/\.$/, ''))
    // The two answers everyone could copy: both callers say the same facts as the records
    for (const c of p.callers) {
      expect(reply('badge', c.id)).toMatch(/six/i)
      expect(reply('project', c.id)).toMatch(/Project Voyager\. We started it in 2018/)
    }
  })

  it('every question card is asked by Agent Z and answered by both callers, and NOVA comments the first time', () => {
    expect(ids(p.questions)).toEqual(['badge', 'project', 'dec18', 'message'])
    for (const q of p.questions) {
      const b = ch.beats.find(x => x.event === `p.9.2.ask:${q.id}`)!
      expect(b.lines.map(l => [l.speaker, l.text])).toEqual([['Z', q.label], ['CALLER 1', q.replies.caller1], ['CALLER 2', q.replies.caller2]])
      expect(ch.beats.filter(x => x.event === `p.9.2.first:${q.id}`), q.id).toHaveLength(1)
    }
    expect(ch.beats.filter(x => x.event === 'p.9.2.asked:all')).toHaveLength(1)
  })
})

describe('chapter 9 content: matches the approved script', () => {
  const page = readFileSync(new URL('../docs/game-script.html', import.meta.url), 'utf8')
  const nvStart = page.indexOf('const NV=') + 'const NV='.length
  const nv = JSON.parse(page.slice(nvStart, page.indexOf(';\n', nvStart))) as Record<string, [string, string[][]][]>
  const chStart = page.search(/\{"?n"?: ?9, "date"/)
  const chEnd = page.slice(chStart).search(/,\n\{"?n"?: ?10,/) + chStart
  const entry = JSON.parse(page.slice(chStart, chEnd))
  const game = new Set([...ch.beats.flatMap(b => b.lines), ...ch.nextSteps.map(n => n.line)].map(l => `${l.speaker}|${l.text}`))

  it('has every line from the script artifact', () => {
    const script = [...entry.lines as string[][], ...Object.entries(nv).filter(([id]) => id.startsWith('9.')).flatMap(([, stages]) => stages.flatMap(([, lines]) => lines))]
    expect(script.length).toBeGreaterThan(40)
    expect(script.filter(([speaker, text]) => !game.has(`${speaker}|${text}`))).toEqual([])
  })

  it('has the ending call and the three guess lines', () => {
    const block = page.slice(page.indexOf(',9:`'), page.indexOf('`', page.indexOf(',9:`') + 4))
    const lines = [...block.matchAll(/<span class="sp [^"]*">([^<]+)<\/span><span class="tx">(?:<span class="trg">[^<]*<\/span>)?([^<]+)<\/span>/g)]
      .map(m => [m[1], m[2].replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'")]).filter(([, t]) => !t.startsWith('（'))
    expect(lines.length).toBeGreaterThan(25)
    expect(lines.filter(([speaker, text]) => !game.has(`${speaker}|${text}`))).toEqual([])
    expect(ch.beats.filter(b => b.event === 'chapter.end').map(b => b.id)).toEqual(['b.9.end', 'b.9.guess.team', 'b.9.guess.outside', 'b.9.guess.unsure', 'b.9.end.after'])
  })
})
