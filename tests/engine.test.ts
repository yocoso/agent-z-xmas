import { circuitStatus, rotateMask } from '../src/field-mechanics'
import { describe, expect, it } from 'vitest'
import { accepts, available, chapter, cipherCells, complete, evidence, fresh, matchesAttempts,
  pinFeedback, puzzleById, readSave, reduce, referenceAnswer, routeCost, routeRemaining, validRoute, type Cipher, type Pin, type Route, type Circuit, type Logic } from '../src/engine'

const pin = puzzleById.get('office-pin') as Pin
const route = puzzleById.get('scout-route') as Route
const radio = puzzleById.get('radio-cipher') as Cipher

describe('authoring', () => {
  it('provides an accepted parent reference answer for every puzzle', () => {
    for (const puzzle of chapter.puzzles) expect(accepts(puzzle, referenceAnswer(puzzle))).toBe(true)
  })

  it('has unique IDs, valid object references and consistent, acyclic prerequisites', () => {
    const ids = [...chapter.objects, ...chapter.puzzles, ...chapter.puzzles.map(p => p.reward), ...evidence].map(item => item.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const object of chapter.objects) if (object.puzzleId) expect(puzzleById.has(object.puzzleId)).toBe(true)
    for (const item of evidence) {
      expect(item.objectId ? chapter.objects.some(object => object.id === item.objectId) :
        puzzleById.has(item.requires!)).toBe(true)
    }
    const visited = new Set<string>()
    while (visited.size < chapter.puzzles.length) {
      const reachable = chapter.puzzles.filter(p => !visited.has(p.id) && p.requires.every(id => visited.has(id)))
      expect(reachable.length).toBeGreaterThan(0)
      for (const puzzle of reachable) {
        expect(puzzle.hints).toHaveLength(3)
        expect(puzzle.hints.every(Boolean)).toBe(true)
        expect([...puzzle.unlocks].sort()).toEqual(chapter.puzzles.filter(p => p.requires.includes(puzzle.id)).map(p => p.id).sort())
        visited.add(puzzle.id)
      }
    }
  })

  it('proves the PIN is unique across every four-digit candidate', () => {
    const solutions = Array.from({ length: 10000 }, (_, index) => String(index).padStart(4, '0'))
      .filter(candidate => matchesAttempts(pin, candidate))
    expect(solutions).toEqual([pin.answer])
    expect(pin.answer).toBe('5281')
    expect(pinFeedback('1123', '1111')).toEqual({ exact: 2, misplaced: 0 })
  })

  it('enumerates valid scout paths within the supplied budget', () => {
    const ids = route.nodes.map(node => node.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect([route.start, route.finish, ...route.requiredOrder].every(id => ids.includes(id))).toBe(true)
    expect(route.edges.every(([a, b, cost]) => a !== b && ids.includes(a) && ids.includes(b) &&
      Number.isInteger(cost) && cost > 0)).toBe(true)
    expect(new Set(route.edges.map(([a, b]) => [a, b].sort().join('/'))).size).toBe(route.edges.length)
    const solutions: string[][] = []
    function explore(path: string[]) {
      if (routeCost(route, path) > route.energy - route.minimumRemaining) return
      if (validRoute(route, path)) solutions.push(path)
      for (const id of ids) explore([...path, id])
    }
    explore([route.start])
    expect(solutions).toEqual([['dock', 'hub', 'workshop', 'hub', 'comms', 'control', 'exit']])
    expect(routeCost(route, route.exampleSolution)).toBe(15)
    expect(accepts(route, route.exampleSolution)).toBe(true)
    expect(accepts({ ...route, energy: 22 }, ['dock', 'workshop', 'comms', 'control', 'exit'])).toBe(true)
    expect(accepts(route, ['dock', 'hub', 'comms', 'control', 'exit'])).toBe(false)
    expect(accepts({ ...route, energy: 30 }, ['dock','hub','comms','hub','workshop','comms','control','exit'])).toBe(false)
  })

  it('decodes every cipher coordinate and supports the combined I/J cell', () => {
    expect(radio.grid).toHaveLength(5)
    expect(radio.grid.every(row => row.length === 5)).toBe(true)
    expect(radio.grid.flat().join('').replace('/', '')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ')
    expect(cipherCells(radio).join('')).toBe(radio.answer)
    expect(accepts(radio, ' endeavour ')).toBe(true)
    const combined = { ...radio, message: [24], answer: 'I' }
    expect(accepts(combined, 'I')).toBe(true)
    expect(accepts(combined, 'J')).toBe(true)
    expect(accepts(radio, 'ENDEAVOR')).toBe(false)
  })
})

describe('case progress', () => {
  it('preserves paused drafts and hints, gates rewards and supports a cascading reset', () => {
    let save = fresh()
    expect(available(save, route)).toBe(false)
    expect(reduce(save, { type: 'skip', id: route.id })).toBe(save)
    save = reduce(save, { type: 'navigate', scene: 'object:computer' })
    save = reduce(save, { type: 'draft', id: pin.id, draft: '52' })
    for (let i = 0; i < 4; i++) save = reduce(save, { type: 'hint', id: pin.id })
    save = reduce(save, { type: 'pause' })
    save = reduce(readSave(JSON.stringify(save)), { type: 'resume' })
    expect(save.scene).toBe('object:computer')
    expect(save.notes[pin.id]).toMatchObject({ draft: '52', hints: 3 })
    save = reduce(save, { type: 'submit', id: pin.id })
    expect(save.notes[pin.id].feedback).toBeTruthy()
    for (const [puzzle, draft] of [[pin, pin.answer], [route, route.exampleSolution], [radio, radio.answer]] as const) {
      if (puzzle === radio) {
        expect(available(save, radio)).toBe(false)
        expect(reduce(save, { type: 'take-manual' })).toBe(save)
        save = reduce(save, { type: 'navigate', scene: 'object:bookshelf' })
        save = reduce(save, { type: 'take-manual' })
        expect(available(readSave(JSON.stringify(save)), radio)).toBe(true)
      }
      save = reduce(save, { type: 'draft', id: puzzle.id, draft })
      save = reduce(save, { type: 'submit', id: puzzle.id })
      expect(save.notes[puzzle.id].status).toBe('solved')
    }
    expect(complete(save)).toBe(false)
    expect(reduce(save, { type: 'navigate', scene: 'ending' })).toBe(save)
    save = reduce(save, { type: 'navigate', scene: 'office' })
    save = reduce(save, { type: 'pause' })
    save = reduce(save, { type: 'reset', id: pin.id })
    expect(save.resume).toBe('office')
    expect(save.notes).toEqual({})
    expect(save.manualFound).toBeUndefined()
    expect(readSave(JSON.stringify(save))).toEqual(save)
  })

  it('preserves completed cases from the previous base map and restores the manual', () => {
    const previous = { ...fresh(), scene: 'ending', notes: {
      [pin.id]: { status: 'solved', draft: pin.answer },
      [route.id]: { status: 'solved', draft: ['A', 'C', 'D', 'E'] },
      [radio.id]: { status: 'solved', draft: radio.answer },
    } }
    const migrated = readSave(JSON.stringify(previous))
    expect(migrated.scene).toBe('office')
    expect(migrated.manualFound).toBe(true)
    expect(complete(migrated)).toBe(false)
    expect(migrated.notes[radio.id]?.status).toBe('solved')
  })

  it('rejects invalid imports and restores eligible parent unlocks', () => {
    const initial = fresh()
    const unlocked = reduce(initial, { type: 'skip', id: pin.id })
    expect(available(readSave(JSON.stringify(unlocked)), route)).toBe(true)
    expect(() => readSave(JSON.stringify({ ...initial, notes: { [radio.id]: { status: 'skipped' } } }))).toThrow()
    expect(() => readSave(JSON.stringify({ ...initial, scene: 'something else' }))).toThrow()
    expect(() => readSave(JSON.stringify({ ...initial, notes: { [pin.id]: { status: 'solved' } } }))).toThrow()
  })
})

describe('investigation workspace', () => {
  it('persists and toggles deduction marks without changing the PIN', () => {
    const drafted = reduce(fresh(), { type: 'draft', id: pin.id, draft: '52' })
    const marked = reduce(reduce(drafted, { type: 'mark', id: pin.id, mark: 'digit:9' }),
      { type: 'mark', id: pin.id, mark: 'position:1:5' })
    const withNotes = readSave(JSON.stringify(reduce(marked, { type: 'journal-notes', text: 'Compare both pickup times.' })))
    expect(withNotes.investigationNotes).toBe('Compare both pickup times.')
    expect(withNotes.notes[pin.id]).toEqual({ draft: '52', marks: ['digit:9', 'position:1:5'] })
    const toggled = reduce(withNotes, { type: 'mark', id: pin.id, mark: 'digit:9' })
    expect(toggled.notes[pin.id].marks).toEqual(['position:1:5'])
    expect(reduce(toggled, { type: 'mark', id: pin.id, mark: 'position:5:5' })).toBe(toggled)
  })
})

describe('expanded Day 1', () => {
  const power = puzzleById.get('lab-power') as Circuit
  const signals = puzzleById.get('signal-grid') as Logic
  const supply = puzzleById.get('supply-run') as Route
  const board = puzzleById.get('case-board')!
  const signalAnswer = ['2', 'green', '6', 'blue', '9', 'red']
  const circuitAnswer = power.tiles.map(() => '0')
  const boardAnswer = ['endeavour-lead', 'compass-sketch', 'voyager-lead', 'security-log']

  it('has exactly one physical wiring solution and one signal file', () => {
    const configurations = power.tiles.reduce<string[][]>((prior, tile) => {
      const turns = [0, 1, 2, 3].filter((turn, index, all) =>
        all.findIndex(value => rotateMask(tile.mask, value) === rotateMask(tile.mask, turn)) === index)
      return prior.flatMap(values => turns.map(turn => [...values, String(turn)]))
    }, [[]])
    expect(configurations.filter(draft => accepts(power, draft))).toEqual([circuitAnswer])
    expect(circuitStatus(power, power.tiles.map(tile => String(tile.start))).solved).toBe(false)
    const assignments = signals.entities.reduce<string[][]>((rows) =>
      rows.flatMap(row => signals.categories[0].values.flatMap(day =>
        signals.categories[1].values.map(colour => [...row, String(day), String(colour)]))), [[]])
    expect(assignments.filter(draft => accepts(signals, draft))).toEqual([signalAnswer])
  })

  it('supports valid alternate supply routes without reusing batteries or departing the antenna', () => {
    expect(routeRemaining(supply, ['H', 'B'])).toBe(8)
    expect(routeRemaining(supply, ['H', 'B', 'C', 'B'])).toBe(4)
    expect(accepts(supply, supply.exampleSolution)).toBe(true)
    expect(accepts(supply, ['H', 'C', 'B', 'T', 'D', 'A'])).toBe(true)
    expect(accepts(supply, ['H', 'T', 'A'])).toBe(false)
    expect(accepts(supply, ['H', 'B', 'T', 'D', 'A', 'D', 'A'])).toBe(false)
  })

  it('plays through all rooms, resumes a draft, and returns to the office on a cascading reset', () => {
    let save = fresh()
    function go(scene: typeof save.scene & Exclude<typeof save.scene, 'paused'>) {
      save = reduce(save, { type: 'navigate', scene })
      expect(save.scene).toBe(scene)
    }
    function solve(id: string, draft: string | string[]) {
      save = reduce(save, { type: 'draft', id, draft })
      save = reduce(save, { type: 'submit', id })
      expect(save.notes[id]?.status).toBe('solved')
      save = readSave(JSON.stringify(save))
    }
    expect(reduce(save, { type: 'navigate', scene: 'lab' })).toBe(save)
    go('object:computer')
    solve(pin.id, pin.answer)
    solve(route.id, route.exampleSolution)
    go('object:bookshelf')
    save = reduce(save, { type: 'take-manual' })
    solve(radio.id, radio.answer)
    expect(available(save, puzzleById.get('hq-report')!)).toBe(false)
    go('object:answering-machine')
    go('object:communicator')
    solve('hq-report', 'keep-both')
    go('lab')
    expect(reduce(save, { type: 'navigate', scene: 'base' })).toBe(save)
    expect(available(save, signals)).toBe(false)
    go('object:workbench')
    go('object:velvet-case')
    go('object:whiteboard')
    solve(signals.id, signalAnswer)
    expect(save.notes[power.id]).toBeUndefined()
    go('object:power-panel')
    solve(power.id, circuitAnswer)
    go('base')
    go('object:supply-crates')
    go('object:console')
    save = reduce(save, { type: 'draft', id: supply.id, draft: ['H', 'B'] })
    save = reduce(save, { type: 'pause' })
    save = reduce(readSave(JSON.stringify(save)), { type: 'resume' })
    expect(save.scene).toBe('object:console')
    expect(save.notes[supply.id].draft).toEqual(['H', 'B'])
    solve(supply.id, supply.exampleSolution)
    go('object:antenna')
    expect(available(save, board)).toBe(false)
    go('object:coast-map')
    go('object:corkboard')
    solve(board.id, boardAnswer)
    expect(complete(save)).toBe(true)
    go('ending')
    save = reduce(save, { type: 'reset', id: pin.id })
    expect(save.scene).toBe('office')
    expect(complete(save)).toBe(false)
  })
})
