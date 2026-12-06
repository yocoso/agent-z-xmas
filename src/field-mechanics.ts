export interface CircuitData {
  width: number
  height: number
  tiles: { x: number; y: number; mask: number; start: number }[]
  ports: { x: number; y: number; side: number; label: string; source?: boolean }[]
}

export const directions = [
  { bit: 1, opposite: 4, dx: 0, dy: -1 },
  { bit: 2, opposite: 8, dx: 1, dy: 0 },
  { bit: 4, opposite: 1, dx: 0, dy: 1 },
  { bit: 8, opposite: 2, dx: -1, dy: 0 },
]

export function rotateMask(mask: number, turns: number) {
  return ((mask << turns) | (mask >> (4 - turns))) & 15
}

export function circuitStatus(puzzle: CircuitData, draft: string[]) {
  const masks = puzzle.tiles.map((tile, index) => rotateMask(tile.mask, Number(draft[index] ?? tile.start)))
  const sources = puzzle.ports.filter(port => port.source)
  const lit = new Set<number>()
  let loose = 0
  for (const port of sources) {
    const i = puzzle.tiles.findIndex(tile => tile.x === port.x && tile.y === port.y)
    if (i >= 0 && masks[i] & port.side) lit.add(i)
  }
  const adjacent: number[][] = puzzle.tiles.map(() => [])
  for (const [index, tile] of puzzle.tiles.entries()) {
    for (const { bit, opposite, dx, dy } of directions) {
      if (!(masks[index] & bit)) continue
      const neighbour = puzzle.tiles.findIndex(next => next.x === tile.x + dx && next.y === tile.y + dy)
      if (neighbour >= 0 && masks[neighbour] & opposite) adjacent[index].push(neighbour)
      else if (!puzzle.ports.some(port => port.x === tile.x && port.y === tile.y && port.side === bit)) loose++
    }
  }
  for (const index of lit) for (const neighbour of adjacent[index]) lit.add(neighbour)
  const ports = puzzle.ports.map(port => {
    const i = puzzle.tiles.findIndex(tile => tile.x === port.x && tile.y === port.y)
    return lit.has(i) && Boolean(masks[i] & port.side)
  })
  return { masks, lit, ports, loose, solved: loose === 0 && lit.size === puzzle.tiles.length && ports.every(Boolean) }
}

export interface LogicData {
  entities: string[]
  entityCategory: string
  categories: { id: string; label: string; values: (string | number)[] }[]
  clues: { text: string; check: { type: 'same' | 'different' | 'compare'; a: string; b: string;
    category?: string; op?: 'gt' | 'diff'; diff?: number } }[]
}

export function logicMatches(puzzle: LogicData, draft: string[]) {
  if (draft.length !== puzzle.entities.length * puzzle.categories.length) return false
  for (const [i, category] of puzzle.categories.entries()) {
    const values = puzzle.entities.map((_, row) => draft[row * puzzle.categories.length + i])
    if (new Set(values).size !== values.length || !values.every(value => category.values.map(String).includes(value))) return false
  }
  function rowOf(key: string) {
    const [category, value] = key.split(':')
    if (category === puzzle.entityCategory) return puzzle.entities.indexOf(value)
    const column = puzzle.categories.findIndex(item => item.id === category)
    return puzzle.entities.findIndex((_, row) => draft[row * puzzle.categories.length + column] === value)
  }
  return puzzle.clues.every(({ check }) => {
    const a = rowOf(check.a)
    const b = rowOf(check.b)
    if (a < 0 || b < 0) return false
    if (check.type === 'same') return a === b
    if (check.type === 'different') return a !== b
    const column = puzzle.categories.findIndex(item => item.id === check.category)
    const delta = Number(draft[a * puzzle.categories.length + column]) - Number(draft[b * puzzle.categories.length + column])
    return check.op === 'gt' ? delta > 0 : delta === check.diff
  })
}
