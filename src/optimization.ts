export interface Optimization {
  limits: number[]
  required: string[]
  oneOf: string[][]
  dependencies: string[][]
  exclusions: string[][]
  items: { id: string; costs: number[]; value: number }[]
}

export function evaluateSelection(puzzle: Optimization, ids: string[]) {
  const chosen = new Set(ids)
  const items = puzzle.items.filter(item => chosen.has(item.id))
  const costs = puzzle.limits.map((_, index) => items.reduce((sum, item) => sum + item.costs[index], 0))
  const value = items.reduce((sum, item) => sum + item.value, 0)
  const feasible = ids.length === items.length &&
    costs.every((cost, index) => cost <= puzzle.limits[index]) &&
    puzzle.required.every(id => chosen.has(id)) &&
    puzzle.oneOf.every(group => group.some(id => chosen.has(id))) &&
    puzzle.dependencies.every(([item, prerequisite]) => !chosen.has(item) || chosen.has(prerequisite)) &&
    puzzle.exclusions.every(group => group.filter(id => chosen.has(id)).length <= 1)
  return { costs, value, feasible }
}

export function optimalSelections(puzzle: Optimization) {
  let best = -Infinity
  let solutions: string[][] = []
  function visit(index: number, ids: string[]) {
    const item = puzzle.items[index]
    if (item) {
      visit(index + 1, ids)
      visit(index + 1, [...ids, item.id])
      return
    }
    const { feasible, value } = evaluateSelection(puzzle, ids)
    if (!feasible || value < best) return
    if (value > best) {
      best = value
      solutions = []
    }
    solutions.push(ids)
  }
  visit(0, [])
  return { value: Number.isFinite(best) ? best : null, solutions }
}
