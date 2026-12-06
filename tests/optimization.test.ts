import { describe, expect, it } from 'vitest'
import benchmarks from '../content/optimization-benchmarks.json'
import { evaluateSelection, optimalSelections } from '../src/optimization'

describe('approved optimization benchmarks', () => {
  it('finds both and only the two optimal Compass configurations', () => {
    const [compass] = benchmarks
    const solutions = [
      ['navigation', 'archive', 'scanner', 'lighting'],
      ['communications', 'navigation', 'archive'],
    ]
    expect(optimalSelections(compass)).toEqual({ value: 26, solutions })
    for (const solution of solutions) {
      expect(evaluateSelection(compass, solution)).toEqual({ costs: [17], value: 26, feasible: true })
    }
    expect(evaluateSelection(compass, ['communications', 'navigation', 'scanner']).feasible).toBe(false)
    expect(evaluateSelection(compass, ['navigation', 'navigation']).feasible).toBe(false)
  })

  it('finds both and only the two optimal cargo manifests', () => {
    const [, cargo] = benchmarks
    const solutions = [
      ['robot', 'telescope', 'battery', 'tools'],
      ['satellite', 'telescope', 'samples'],
    ]
    expect(optimalSelections(cargo)).toEqual({ value: 25, solutions })
    expect(evaluateSelection(cargo, solutions[0])).toEqual({ costs: [95, 12], value: 25, feasible: true })
    expect(evaluateSelection(cargo, solutions[1])).toEqual({ costs: [90, 12], value: 25, feasible: true })
    expect(evaluateSelection(cargo, ['robot', 'telescope']).feasible).toBe(false)
    expect(evaluateSelection(cargo, ['battery', 'samples', 'tools']).feasible).toBe(false)
  })
})
