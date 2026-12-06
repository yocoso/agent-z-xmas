import { circuitStatus, logicMatches, type CircuitData, type LogicData } from './field-mechanics'
import data from '../content/day1-slice.json'
import supplemental from '../content/day1-evidence.json'

interface BasePuzzle {
  id: string
  requires: string[]
  requiresEvidence?: string[]
  prompt: string
  hints: string[]
  unlocks: string[]
  reward: { id: string; text: string; title?: string }
}
export interface Pin extends BasePuzzle {
  type: 'pin-deduction'
  attempts: { guess: string; exact: number; misplaced: number }[]
  answer: string
}
export interface Route extends BasePuzzle {
  type: 'graph-route'
  nodes: { id: string; label: string; x: number; y: number }[]
  edges: [string, string, number][]
  start: string
  finish: string
  requiredOrder: string[]
  energy: number
  minimumRemaining: number
  exampleSolution: string[]
  capacity?: number
  pickups?: Record<string, number>
}
export interface Cipher extends BasePuzzle {
  type: 'polybius'
  grid: string[][]
  message: number[]
  answer: string
}
export interface Choice extends BasePuzzle {
  type: 'choice'
  options: { id: string; text: string; feedback: string }[]
  correct: string[]
}
export interface Circuit extends BasePuzzle, CircuitData { type: 'circuit'; solution: number[] }
export interface Logic extends BasePuzzle, LogicData {
  type: 'logic-grid'
  answer: Record<string, Record<string, string | number>>
}
export interface CaseBoard extends BasePuzzle {
  type: 'evidence-match'
  questions: { id: string; text: string; accept: string[]; options: string[]; feedback: string }[]
}
export type Puzzle = Pin | Route | Cipher | Choice | Circuit | Logic | CaseBoard
export type Room = 'office' | 'lab' | 'base'
interface RoomObject {
  id: string
  label: string
  description?: string
  followUp?: { text: string; target: string; label: string }
  puzzleId?: string
  room?: Room
  destination?: Room
  requires?: string
}
interface Chapter {
  schemaVersion: number
  chapterId: string
  title: string
  language: string
  briefing: string
  officeIntro: string
  ending: string
  objects: RoomObject[]
  puzzles: Puzzle[]
}

export const chapter = data as Chapter
export const evidence = supplemental
export function collectedEvidence(save: Save) {
  return [
    ...evidence.filter(item => {
      const object = chapter.objects.find(entry => entry.id === item.objectId)
      const dependencies = [item.requires, object?.requires]
      return (!item.objectId || (save.inspected.includes(item.objectId) && roomAvailable(save, object?.room ?? 'office'))) &&
        dependencies.every(id => !id || Boolean(save.notes[id]?.status))
    }),
    ...chapter.puzzles.filter(puzzle => save.notes[puzzle.id]?.status).map(puzzle => ({
      id: puzzle.reward.id,
      title: puzzle.reward.title ?? puzzle.reward.id,
      text: puzzle.reward.text,
    })),
  ]
}
export const puzzleById = new Map(chapter.puzzles.map(puzzle => [puzzle.id, puzzle]))

export function pinFeedback(pin: string, guess: string) {
  const exact = [...guess].filter((digit, index) => pin[index] === digit).length
  const shared = [...new Set(guess)].reduce((count, digit) =>
    count + Math.min(pin.split(digit).length - 1, guess.split(digit).length - 1), 0)
  return { exact, misplaced: shared - exact }
}

export function validPin(pin: string) {
  return /^\d{4}$/.test(pin) && new Set(pin).size === 4
}

export function matchesAttempts(puzzle: Pin, pin: string) {
  return validPin(pin) && puzzle.attempts.every(({ guess, exact, misplaced }) => {
    const feedback = pinFeedback(pin, guess)
    return feedback.exact === exact && feedback.misplaced === misplaced
  })
}

export function routeRemaining(puzzle: Route, path: string[]) {
  if (path[0] !== puzzle.start) return -Infinity
  let energy = puzzle.energy
  const visited = new Set([puzzle.start])
  for (let i = 1; i < path.length; i++) {
    const from = path[i - 1]
    const to = path[i]
    if (puzzle.pickups && from === puzzle.finish) return -Infinity
    const edge = puzzle.edges.find(([a, b]) => (a === from && b === to) || (b === from && a === to))
    if (!edge || edge[2] > energy) return -Infinity
    energy -= edge[2]
    const pickup = puzzle.pickups?.[to]
    if (pickup && !visited.has(to)) energy = Math.min(puzzle.capacity ?? Infinity, energy + pickup)
    visited.add(to)
  }
  return energy
}

export function routeCost(puzzle: Route, path: string[]) {
  return puzzle.energy - routeRemaining(puzzle, path)
}

export function previousScoutPath(draft: unknown): boolean {
  return Array.isArray(draft) && draft.join(',') === 'A,C,D,E'
}

export function validRoute(puzzle: Route, path: string[]) {
  if (path.at(-1) !== puzzle.finish || routeCost(puzzle, path) > puzzle.energy - puzzle.minimumRemaining) return false
  let previous = -1
  for (const stop of puzzle.requiredOrder) {
    const index = path.indexOf(stop)
    if (index <= previous) return false
    previous = index
  }
  return true
}

export function cipherCells(puzzle: Cipher) {
  return puzzle.message.map(pair => puzzle.grid[Math.floor(pair / 10) - 1]?.[pair % 10 - 1] ?? '')
}

export function accepts(puzzle: Puzzle, value: string | string[]) {
  if (puzzle.type === 'graph-route') return Array.isArray(value) && validRoute(puzzle, value)
  if (puzzle.type === 'choice') return typeof value === 'string' && puzzle.correct.includes(value)
  if (puzzle.type === 'circuit') return Array.isArray(value) && validDraft(puzzle, value) && circuitStatus(puzzle, value).solved
  if (puzzle.type === 'logic-grid') return Array.isArray(value) && logicMatches(puzzle, value)
  if (puzzle.type === 'evidence-match') return Array.isArray(value) && value.length === puzzle.questions.length &&
    puzzle.questions.every((question, index) => question.accept.includes(value[index]))
  if (typeof value !== 'string') return false
  if (puzzle.type === 'pin-deduction') return matchesAttempts(puzzle, value)
  const letters = value.trim().toUpperCase()
  const cells = cipherCells(puzzle)
  return letters.length === cells.length &&
    cells.every((cell, index) => cell.split('/').includes(letters[index]))
}

export function referenceAnswer(puzzle: Puzzle): string | string[] {
  switch (puzzle.type) {
    case 'pin-deduction':
    case 'polybius': return puzzle.answer
    case 'graph-route': return puzzle.exampleSolution
    case 'choice': return puzzle.correct[0]
    case 'circuit': return puzzle.solution.map(String)
    case 'logic-grid': return puzzle.entities.flatMap(entity =>
      puzzle.categories.map(category => String(puzzle.answer[entity][category.id])))
    case 'evidence-match': return puzzle.questions.map(question => question.accept[0])
  }
}

type Status = 'solved' | 'skipped'
type Scene = 'incoming-call' | 'briefing' | Room | 'ending' | 'paused' | `object:${string}`
type Draft = string | string[]
interface Notes { marks?: string[]; draft?: Draft; hints?: number; feedback?: string; status?: Status }
export interface Save {
  version: 1
  chapterId: string
  scene: Scene
  resume: Exclude<Scene, 'paused'>
  manualFound?: true
  investigationNotes?: string
  inspected: string[]
  notes: Record<string, Notes>
}

export function fresh(): Save {
  return { version: 1, chapterId: chapter.chapterId, scene: 'incoming-call', resume: 'office', inspected: [], notes: {} }
}

export function available(save: Save, puzzle: Puzzle) {
  return (puzzle.type !== 'polybius' || save.manualFound === true) &&
    puzzle.requires.every(id => Boolean(save.notes[id]?.status)) &&
    (puzzle.requiresEvidence ?? []).every(id => collectedEvidence(save).some(item => item.id === id))
}

export function roomAvailable(save: Save, room: Room) {
  return room === 'office' || Boolean(save.notes[room === 'lab' ? 'hq-report' : 'lab-power']?.status)
}

function sceneAvailable(save: Save, scene: Scene) {
  if (scene === 'lab' || scene === 'base') return roomAvailable(save, scene)
  const object = chapter.objects.find(item => scene === `object:${item.id}`)
  return (!object || roomAvailable(save, object.room ?? 'office')) && (scene !== 'ending' || complete(save))
}

export function complete(save: Save) {
  return chapter.puzzles.every(puzzle => Boolean(save.notes[puzzle.id]?.status))
}

type Action =
  | { type: 'take-manual' }
  | { type: 'navigate'; scene: Exclude<Scene, 'paused'> }
  | { type: 'pause' | 'resume' }
  | { type: 'journal-notes'; text: string }
  | { type: 'mark'; id: string; mark: string }
  | { type: 'draft'; id: string; draft: Draft }
  | { type: 'submit' | 'hint' | 'skip' | 'reset'; id: string }
  | { type: 'replace'; save: Save }

function validScene(scene: unknown) {
  return scene === 'incoming-call' || scene === 'briefing' || scene === 'office' || scene === 'lab' || scene === 'base' || scene === 'ending' ||
    chapter.objects.some(object => scene === `object:${object.id}`)
}

function validMark(mark: unknown): mark is string {
  return typeof mark === 'string' && /^(?:digit:[0-9]|position:[1-4]:[0-9])$/.test(mark)
}

function validDraft(puzzle: Puzzle, draft: unknown): draft is Draft {
  if (puzzle.type === 'graph-route') {
    const budget = puzzle.energy + Object.values(puzzle.pickups ?? {}).reduce((sum, amount) => sum + amount, 0)
    return Array.isArray(draft) && draft.length <= budget + 1 && routeRemaining(puzzle, draft) >= 0
  }
  if (puzzle.type === 'choice') return typeof draft === 'string' && puzzle.options.some(option => option.id === draft)
  if (puzzle.type === 'circuit') return Array.isArray(draft) && draft.length === puzzle.tiles.length &&
    draft.every(value => typeof value === 'string' && /^[0-3]$/.test(value))
  if (puzzle.type === 'logic-grid') return Array.isArray(draft) && draft.length === puzzle.entities.length * puzzle.categories.length &&
    draft.every((value, i) => value === '' || puzzle.categories[i % puzzle.categories.length].values.map(String).includes(value))
  if (puzzle.type === 'evidence-match') return Array.isArray(draft) && draft.length === puzzle.questions.length &&
    draft.every(value => typeof value === 'string' && (value === '' || /^[a-z0-9-]{1,40}$/.test(value)))
  if (typeof draft !== 'string') return false
  return puzzle.type === 'pin-deduction' ? /^\d{0,4}$/.test(draft) : /^[a-z ]{0,32}$/i.test(draft)
}

export function reduce(save: Save, action: Action): Save {
  if (action.type === 'journal-notes') return { ...save, investigationNotes: action.text.slice(0, 2000) }
  if (action.type === 'take-manual') {
    return save.scene === 'object:bookshelf' && save.notes['scout-route']?.status
      ? { ...save, manualFound: true } : save
  }
  if (action.type === 'replace') return action.save
  if (action.type === 'pause') return save.scene === 'paused' ? save : { ...save, resume: save.scene, scene: 'paused' }
  if (action.type === 'resume') return save.scene === 'paused' ? { ...save, scene: save.resume } : save
  if (action.type === 'navigate') {
    if (!validScene(action.scene) || !sceneAvailable(save, action.scene)) return save
    const objectId = action.scene.startsWith('object:') ? action.scene.slice(7) : ''
    const inspected = objectId && !save.inspected.includes(objectId) ? [...save.inspected, objectId] : save.inspected
    return { ...save, scene: action.scene, inspected }
  }
  if (!('id' in action)) return save
  const puzzle = puzzleById.get(action.id)
  if (!puzzle) return save
  if (action.type === 'reset') {
    const removed = new Set([puzzle.id])
    for (const id of removed) for (const dependent of puzzleById.get(id)?.unlocks ?? []) removed.add(dependent)
    const notes = Object.fromEntries(Object.entries(save.notes).filter(([id]) => !removed.has(id)))
    const next = { ...save, notes, manualFound: removed.has('scout-route') ? undefined : save.manualFound }
    return {
      ...next,
      scene: sceneAvailable(next, save.scene) ? save.scene : 'office',
      resume: sceneAvailable(next, save.resume) ? save.resume : 'office',
    }
  }
  const note = save.notes[puzzle.id] ?? {}
  if (!available(save, puzzle) || note.status) return save
  const update = (next: Notes) => ({ ...save, notes: { ...save.notes, [puzzle.id]: next } })
  switch (action.type) {
    case 'mark': {
      if (puzzle.type !== 'pin-deduction' || !validMark(action.mark)) return save
      const marks = note.marks ?? []
      return update({ ...note, marks: marks.includes(action.mark)
        ? marks.filter(mark => mark !== action.mark) : [...marks, action.mark] })
    }
    case 'draft':
      if (!validDraft(puzzle, action.draft)) return save
      if (puzzle.type === 'evidence-match' && Array.isArray(action.draft) &&
          action.draft.some(id => id && !collectedEvidence(save).some(item => item.id === id))) return save
      return update({ ...note, draft: action.draft, feedback: undefined })
    case 'hint':
      return update({ ...note, hints: Math.min((note.hints ?? 0) + 1, puzzle.hints.length) })
    case 'skip':
      return update({ ...note, status: 'skipped', feedback: undefined })
    case 'submit': {
      if (accepts(puzzle, note.draft ?? '')) return update({ ...note, status: 'solved', feedback: undefined })
      if (puzzle.type === 'evidence-match') {
        const draft = Array.isArray(note.draft) ? note.draft : []
        const missing = puzzle.questions.findIndex((_, index) => !draft[index])
        if (missing >= 0) return update({ ...note, feedback: `Question ${missing + 1} still needs a card.` })
        const wrong = puzzle.questions.findIndex((question, index) => !question.accept.includes(draft[index]))
        return update({ ...note, feedback: `Question ${wrong + 1}. ${puzzle.questions[wrong].feedback}` })
      }
      const feedback = puzzle.type === 'pin-deduction'
        ? !validPin(String(note.draft ?? ''))
          ? 'Enter four different digits before sending a PIN.'
          : 'Check your PIN against all four attempts.'
        : puzzle.type === 'graph-route'
          ? 'Check the stops, their order, and your energy before sending the scout to the Exit.'
          : puzzle.type === 'choice'
            ? puzzle.options.find(option => option.id === note.draft)?.feedback ?? 'Choose a response for HQ.'
            : puzzle.type === 'circuit' ? 'Check every wire end and make sure all three outputs are lit.'
            : puzzle.type === 'logic-grid' ? 'Each day and colour is used once. Compare your assignments with all five clues.'
            : 'Check each pair against the manual, row first and column second.'
      return update({ ...note, feedback })
    }
  }
}

export function readSave(raw: string): Save {
  const value = JSON.parse(raw) as Save
  if (!value || value.version !== 1 || value.chapterId !== chapter.chapterId ||
      !(value.scene === 'paused' || validScene(value.scene)) || !validScene(value.resume) ||
      (value.investigationNotes !== undefined && (typeof value.investigationNotes !== 'string' ||
        value.investigationNotes.length > 2000)) ||
      !Array.isArray(value.inspected) || !value.inspected.every(id => chapter.objects.some(object => object.id === id)) ||
      !value.notes || typeof value.notes !== 'object' || Array.isArray(value.notes)) {
    throw new Error('Invalid case file')
  }
  const scout = value.notes['scout-route']
  const currentRoute = puzzleById.get('scout-route')
  if (currentRoute?.type === 'graph-route' && Array.isArray(scout?.draft) &&
      scout.draft.length > 0 && scout.draft.every(id => typeof id === 'string' && /^[A-E]$/.test(id))) {
    if (!scout.status && scout.draft[0] === 'A') delete scout.draft
  }
  if (value.notes['radio-cipher'] && scout?.status && value.manualFound === undefined) value.manualFound = true
  if (value.manualFound !== undefined && (value.manualFound !== true || !scout?.status)) throw new Error('Invalid manual discovery')
  for (const [id, note] of Object.entries(value.notes)) {
    const puzzle = puzzleById.get(id)
    if (!puzzle || !note || typeof note !== 'object' || !available(value, puzzle) ||
        (note.marks !== undefined && (puzzle.type !== 'pin-deduction' || !Array.isArray(note.marks) ||
          note.marks.length > 50 || !note.marks.every(validMark) || new Set(note.marks).size !== note.marks.length)) ||
        (note.draft !== undefined && !validDraft(puzzle, note.draft) &&
          !(puzzle.type === 'graph-route' && note.status === 'solved' && previousScoutPath(note.draft))) ||
        (puzzle.type === 'evidence-match' && Array.isArray(note.draft) &&
          note.draft.some(card => card && !collectedEvidence(value).some(item => item.id === card))) ||
        (note.hints !== undefined && (!Number.isInteger(note.hints) || note.hints < 0 || note.hints > puzzle.hints.length)) ||
        (note.feedback !== undefined && typeof note.feedback !== 'string') ||
        (note.status !== undefined && note.status !== 'skipped' &&
          (note.status !== 'solved' || (!accepts(puzzle, note.draft ?? '') &&
            !(puzzle.type === 'graph-route' && previousScoutPath(note.draft)))))) {
      throw new Error('Invalid puzzle progress')
    }
  }
  // Older saves used the office debrief as the ending.
  const legacyEnding = !value.notes['hq-report'] && ['office-pin', 'scout-route', 'radio-cipher'].every(id => value.notes[id]?.status)
  if (legacyEnding && value.scene === 'ending') value.scene = 'office'
  if (legacyEnding && value.resume === 'ending') value.resume = 'office'
  if (!sceneAvailable(value, value.scene) || !sceneAvailable(value, value.resume)) throw new Error('Incomplete case')
  return value
}
