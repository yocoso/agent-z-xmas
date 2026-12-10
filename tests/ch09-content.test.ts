/**
 * Chapter 9 content proofs: every reference resolves; 9.1 has exactly one picture that works (only in Dr. Orion's
 * order, and the same picture turned or flipped as a whole), checked by trying every order and pose; 9.2's challenge
 * has one answer on the 8.2 key, and it is not the old answer; every approved line is in the game.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import raw from '../content/ch09/chapter.json'
import ch01 from '../content/ch01/chapter.json'
import ch02 from '../content/ch02/chapter.json'
import ch08 from '../content/ch08/chapter.json'
import registry from '../content/assets.json'
import type { CallerCheckPuzzle, Chapter, Condition, CubeKeyPuzzle, CubeSide, LayerPose, LayerStackPuzzle, Puzzle, TextComparePuzzle } from '../src/contracts/chapter'
import { movePose, poseCells, stackMisses, stackPasses, stackPicture, stackTarget, turnCube } from '../src/engine/puzzles'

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
    expect(Object.keys(puzzle('9.1').stageHints!)).toEqual(['pair', 'time'])
    expect(Object.keys(puzzle('9.2').stageHints!)).toEqual(['challenge'])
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
    for (const reason of ['order', 'pair', 'loop']) expect(ch.beats.find(b => b.event === `p.9.1.${reason}`)?.priority, reason).toBe('feedback')
    for (const reason of ['symbol', 'caller']) expect(ch.beats.find(b => b.event === `p.9.2.${reason}`)?.priority, reason).toBe('feedback')
  })

  it('carries the earlier evidence word for word, and the 2.2 guess options', () => {
    const earlier = [...(ch01 as unknown as Chapter).evidence, ...(ch08 as unknown as Chapter).evidence]
    for (const id of ch.start!.evidence!) expect(ch.evidence.find(e => e.id === id)).toEqual(earlier.find(e => e.id === id))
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
  const cells = (id: string, pose: LayerPose) => poseCells(p.layers.find(l => l.id === id)!.cells, pose, p.size)
  const picture = (order: string[], poses: LayerPose[]) => stackPicture(order.map((id, i) => cells(id, poses[i])), p.size)

  it('has three 4 × 4 layers, two rules and five checks', () => {
    expect(p.size).toBe(4)
    expect(ids(p.layers)).toEqual(['EARTH', 'TIME', 'LIFE'])
    expect(p.solution.order).toEqual(['LIFE', 'EARTH', 'TIME'])
    expect(p.rules).toEqual(['Blocks hide anything under them.', 'Lines on top of a block still show.'])
    expect(ids(p.checks)).toEqual(['overlaps', 'branches', 'blocked', 'loose', 'pieces'])
    for (const l of p.layers) for (const [k, v] of Object.entries(l.cells)) {
      expect(k, l.id).toMatch(/^[0-3][0-3]$/)
      expect(v, l.id).toMatch(/^(X|N?E?S?W?)$/)
    }
  })

  it('Turn and Flip reach all eight poses, and pressing them matches turning and flipping the picture', () => {
    const start = p.layers[0].cells
    const reached = new Set<string>()
    let pose: LayerPose = { turn: 0, flip: false }
    let shown = start
    for (const move of ['turn', 'turn', 'turn', 'turn', 'flip', 'turn', 'turn', 'turn', 'flip', 'turn'] as const) {
      pose = movePose(pose, move)
      // Pressing a button changes the picture on screen: turn it a quarter clockwise, or mirror it left to right
      shown = move === 'turn' ? poseCells(shown, { turn: 1, flip: false }, 4) : poseCells(shown, { turn: 0, flip: true }, 4)
      expect(poseCells(start, pose, 4)).toEqual(shown)
      reached.add(JSON.stringify(pose))
    }
    expect(reached.size).toBe(8)
  })

  it("only Dr. Orion's order works, and then only one picture (8 poses of the whole stack)", () => {
    const orders = [['LIFE', 'EARTH', 'TIME'], ['LIFE', 'TIME', 'EARTH'], ['EARTH', 'LIFE', 'TIME'], ['EARTH', 'TIME', 'LIFE'], ['TIME', 'LIFE', 'EARTH'], ['TIME', 'EARTH', 'LIFE']]
    const wins: Record<string, number> = {}
    for (const order of orders) {
      wins[order.join()] = 0
      for (const a of POSES) for (const b of POSES) for (const c of POSES) {
        if (stackPasses(picture(order, [a, b, c]), false)) wins[order.join()]++
      }
    }
    // 8 = the one picture, turned or flipped as a whole (every layer in the same pose change)
    expect(wins).toEqual({ 'LIFE,EARTH,TIME': 8, 'LIFE,TIME,EARTH': 0, 'EARTH,LIFE,TIME': 0, 'EARTH,TIME,LIFE': 0, 'TIME,LIFE,EARTH': 0, 'TIME,EARTH,LIFE': 0 })
  })

  it('the solution poses make one loop of ten squares, and the start does not pass', () => {
    const order = p.solution.order
    const poses = order.map(id => p.solution.poses[id])
    expect(picture(order, poses)).toEqual({ overlaps: 0, branches: 0, blocked: 0, loose: 0, pieces: 1 })
    const layers = order.map((id, i) => cells(id, poses[i]))
    const visible = [0, 1, 2, 3].flatMap(r => [0, 1, 2, 3].map(c => `${r}${c}`)).filter(k => {
      for (const l of layers) { if (l[k] === 'X') return false; if (l[k]) return true }
      return false
    })
    expect(visible).toHaveLength(10)
    // The script's moves from the start: EARTH Turn twice; TIME Turn once
    expect(movePose(movePose({ turn: 0, flip: false }, 'turn'), 'turn')).toEqual(p.solution.poses.EARTH)
    expect(movePose({ turn: 0, flip: false }, 'turn')).toEqual(p.solution.poses.TIME)
    const none = { turn: 0, flip: false }
    expect(stackPasses(picture(order.slice(0, 2), [none, none]), true)).toBe(false)
    expect(stackPasses(picture(order, [none, none, none]), false)).toBe(false)
  })

  it('step 2: with LIFE as it starts, one EARTH pose passes; step 3: one TIME pose passes', () => {
    const none = { turn: 0, flip: false }
    const earth = POSES.filter(b => stackPasses(picture(['LIFE', 'EARTH'], [none, b]), true))
    expect(earth).toEqual([p.solution.poses.EARTH])
    const time = POSES.filter(c => stackPasses(picture(['LIFE', 'EARTH', 'TIME'], [none, p.solution.poses.EARTH, c]), false))
    expect(time).toEqual([p.solution.poses.TIME])
    // Any pose of the top two that passes step 2 leaves exactly one TIME pose for step 3
    for (const a of POSES) for (const b of POSES) {
      if (!stackPasses(picture(['LIFE', 'EARTH'], [a, b]), true)) continue
      expect(POSES.filter(c => stackPasses(picture(['LIFE', 'EARTH', 'TIME'], [a, b, c]), false)), JSON.stringify([a, b])).toHaveLength(1)
    }
  })
})

describe('chapter 9 content: 9.1 dotted loop', () => {
  const p = puzzle<LayerStackPuzzle>('9.1')
  const cells = (id: string, pose: LayerPose) => poseCells(p.layers.find(l => l.id === id)!.cells, pose, p.size)
  /** Visible lines of a stack, top first: what the player sees, blocks hiding what is under them. */
  const lines = (order: string[], poses: LayerPose[]) => {
    const layers = order.map((id, i) => cells(id, poses[i]))
    const out: Record<string, string> = {}
    for (let r = 0; r < p.size; r++) for (let c = 0; c < p.size; c++) {
      const k = `${r}${c}`
      let edges = ''
      for (const l of layers) { if (l[k] === 'X') break; edges += l[k] ?? '' }
      if (edges) out[k] = 'NESW'.split('').filter(e => edges.includes(e)).join('')
    }
    return out
  }
  const onLoop = (shown: Record<string, string>, loop: Record<string, string>) => Object.entries(shown).every(([k, v]) => [...v].every(e => loop[k]?.includes(e)))

  it('every picture that passes step 3 draws exactly the dotted loop, which turns with LIFE', () => {
    let wins = 0
    for (const a of POSES) for (const b of POSES) for (const c of POSES) {
      if (!stackPasses(stackPicture(p.solution.order.map((id, i) => cells(id, [a, b, c][i])), p.size), false)) continue
      wins++
      expect(lines(p.solution.order, [a, b, c])).toEqual(stackTarget(p, a))
    }
    expect(wins).toBe(8)
    // The loop is ten squares, each with two sides
    const loop = stackTarget(p, { turn: 0, flip: false })!
    expect(Object.keys(loop)).toHaveLength(10)
    for (const v of Object.values(loop)) expect(v).toHaveLength(2)
  })

  it('the dotted loop picks out the same answers: one EARTH pose on step 2, one TIME pose on step 3', () => {
    for (const a of POSES) {
      const loop = stackTarget(p, a)!
      const earth = POSES.filter(b => onLoop(lines(['LIFE', 'EARTH'], [a, b]), loop))
      expect(earth, JSON.stringify(a)).toHaveLength(1)
      expect(stackPasses(stackPicture([cells('LIFE', a), cells('EARTH', earth[0])], p.size), true)).toBe(true)
      const key = (x: Record<string, string>) => JSON.stringify(Object.entries(x).sort())
      const time = POSES.filter(c => key(lines(p.solution.order, [a, earth[0], c])) === key(loop))
      expect(time).toHaveLength(1)
    }
  })
})

describe('chapter 9 content: 9.1 as played (turn only, LIFE fixed)', () => {
  const p = puzzle<LayerStackPuzzle>('9.1')
  const none: LayerPose = { turn: 0, flip: false }
  const TURNS: LayerPose[] = [0, 1, 2, 3].map(turn => ({ turn, flip: false }))

  it('has no Flip, a fixed top layer and the dotted-line result text', () => {
    expect(p).toMatchObject({ flip: false, topFixed: true, miss: { ok: 'Every square matches the dotted line', bad: 'Squares off the dotted line' } })
    for (const id of p.solution.order) expect(p.solution.poses[id].flip, id).toBe(false)
    expect(p.solution.poses.LIFE).toEqual(none)
  })

  it('step 2: of EARTH\'s four turns, one passes, and it is the only one with no red squares', () => {
    for (const b of TURNS) {
      const poses = { LIFE: none, EARTH: b, TIME: none }
      const passes = stackPasses(stackPicture([poseCells(p.layers.find(l => l.id === 'LIFE')!.cells, none, 4), poseCells(p.layers.find(l => l.id === 'EARTH')!.cells, b, 4)], 4), true)
      expect(passes, JSON.stringify(b)).toBe(JSON.stringify(b) === JSON.stringify(p.solution.poses.EARTH))
      expect(stackMisses(p, poses, 2).length === 0, JSON.stringify(b)).toBe(passes)
    }
  })

  it('step 3: of TIME\'s four turns, one passes, and it is the only one with no red squares', () => {
    for (const c of TURNS) {
      const poses = { LIFE: none, EARTH: p.solution.poses.EARTH, TIME: c }
      const cells = p.solution.order.map(id => poseCells(p.layers.find(l => l.id === id)!.cells, poses[id as keyof typeof poses], 4))
      const passes = stackPasses(stackPicture(cells, 4), false)
      expect(passes, JSON.stringify(c)).toBe(c.turn === p.solution.poses.TIME.turn)
      expect(stackMisses(p, poses, 3).length === 0, JSON.stringify(c)).toBe(passes)
    }
  })
})

describe('chapter 9 content: 9.2 the challenge', () => {
  const p = puzzle<CallerCheckPuzzle>('9.2')
  const key = (ch08 as unknown as Chapter).puzzles.find(x => x.id === '8.2') as CubeKeyPuzzle

  it('starts the key where 8.2 locked it, and the challenge has one answer that is not the old one', () => {
    const all = new Map<string, Record<CubeSide, string>>()
    const todo = [key.start]
    while (todo.length) {
      const c = todo.pop()!
      if (all.has(JSON.stringify(c))) continue
      all.set(JSON.stringify(c), c)
      for (const m of ['up', 'down', 'left', 'right'] as const) todo.push(turnCube(c, m))
    }
    expect(all.has(JSON.stringify(p.start))).toBe(true)
    expect(p.start).toMatchObject(key.target)
    const hits = [...all.values()].filter(c => c.top === p.challenge.top && c.front === p.challenge.front)
    expect(hits).toHaveLength(1)
    expect(hits[0].right).toBe(p.solution.symbol)
    // Caller 1 plays yesterday's answer: the right side of 8.2's locked key
    expect(p.challenge.replies.caller1).toBe(p.start.right)
    expect(p.challenge.replies.caller1).not.toBe(p.solution.symbol)
    // Exactly one caller said the key's answer, and it is the solution
    expect(Object.entries(p.challenge.replies).filter(([, v]) => v === p.solution.symbol).map(([k]) => k)).toEqual([p.solution.caller])
    expect([...p.faces].sort()).toEqual(key.net.flat().filter(Boolean).sort())
  })

  it('every question card is asked by Agent Z and answered right by both callers', () => {
    const safe = (ch01 as unknown as Chapter).evidence.find(e => e.id === 'ev.card')!.text
    expect(p.questions.find(q => q.id === 'card')!.replies).toEqual({ caller1: safe, caller2: safe })
    for (const q of p.questions) {
      const b = ch.beats.find(x => x.event === `p.9.2.ask:${q.id}`)!
      expect(b.lines.map(l => [l.speaker, l.text])).toEqual([['Z', q.label], ['CALLER 1', q.replies.caller1], ['CALLER 2', q.replies.caller2]])
    }
    expect(p.challenge.after).toBe(2)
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
