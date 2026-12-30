import { square } from '@/domain/numbers'

export type Vec = number[]

export type Mat = number[][]

export interface Estimate {
  mean: Vec
  cov: Mat
}

interface Reading {
  of: Vec
  value: number
  variance: number
}

export interface Step {
  motion: Mat
  expected: Estimate
  known: Estimate
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function at(matrix: Mat, row: number, column: number): number {
  return matrix[row]?.[column] ?? 0
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function predict({ mean, cov }: Estimate, motion: Mat, moved: Vec, noise: Vec): Estimate {
  const spread = multiply(multiply(motion, cov), transpose(motion))
  return {
    mean: motion.map((row, i) => row.reduce((sum, share, j) => sum + share * (mean[j] ?? 0), moved[i] ?? 0)),
    cov: spread.map((row, i) => row.map((value, j) => value + (i === j ? (noise[i] ?? 0) : 0))),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function observe({ mean, cov }: Estimate, { of, value, variance }: Reading): Estimate {
  const shared = cov.map((row) => row.reduce((sum, v, j) => sum + v * (of[j] ?? 0), 0))
  const usual = of.reduce((sum, share, i) => sum + share * (shared[i] ?? 0), 0) + variance
  const miss = value - of.reduce((sum, share, i) => sum + share * (mean[i] ?? 0), 0)
  const odd = Math.max(0, Math.abs(miss) - 2.5 * Math.sqrt(usual))
  const total = usual + square(odd)
  return {
    mean: mean.map((v, i) => v + ((shared[i] ?? 0) * miss) / total),
    cov: cov.map((row, i) => row.map((v, j) => v - ((shared[i] ?? 0) * (shared[j] ?? 0)) / total)),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function doubtOf({ cov }: Estimate, shares: Vec): number {
  const variance = shares.reduce(
    (sum, a, i) => sum + shares.reduce((inner, b, j) => inner + a * b * at(cov, i, j), 0),
    0,
  )
  return Math.sqrt(Math.max(0, variance))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function lookBack(steps: Step[], states: number): Estimate[] {
  const seen: Estimate[] = []
  let after: { step: Step; estimate: Estimate } | null = null
  for (const step of [...steps].reverse()) {
    const known = firstOf(step.known, states)
    const estimate: Estimate = after ? corrected(known, after.step, after.estimate, states) : known
    seen.push(estimate)
    after = { step, estimate }
  }
  return seen.reverse()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function corrected(known: Estimate, next: Step, nextSeen: Estimate, states: number): Estimate {
  const expected = firstOf(next.expected, states)
  const gain = multiply(multiply(known.cov, transpose(block(next.motion, states))), invert(expected.cov))
  const surprise = nextSeen.mean.map((v, i) => v - (expected.mean[i] ?? 0))
  const learned = nextSeen.cov.map((row, i) => row.map((v, j) => v - at(expected.cov, i, j)))
  const added = multiply(multiply(gain, learned), transpose(gain))
  return {
    mean: known.mean.map((v, i) => v + surprise.reduce((sum, miss, j) => sum + at(gain, i, j) * miss, 0)),
    cov: known.cov.map((row, i) => row.map((v, j) => v + at(added, i, j))),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function firstOf({ mean, cov }: Estimate, states: number): Estimate {
  return { mean: mean.slice(0, states), cov: block(cov, states) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function block(matrix: Mat, size: number): Mat {
  return matrix.slice(0, size).map((row) => row.slice(0, size))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function multiply(a: Mat, b: Mat): Mat {
  const columns = transpose(b)
  return a.map((row) => columns.map((column) => row.reduce((sum, v, k) => sum + v * (column[k] ?? 0), 0)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function transpose(matrix: Mat): Mat {
  return (matrix[0] ?? []).map((_, column) => matrix.map((row) => row[column] ?? 0))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function invert(matrix: Mat): Mat {
  const size = matrix.length
  let rows = matrix.map((row, i) => {
    const identity = row.map((_, j) => (i === j ? 1 : 0))
    return [...row.map((v, j) => (i === j ? v + 1e-9 : v)), ...identity]
  })
  for (let i = 0; i < size; i++) rows = cleared(rows, i)
  return rows.map((row) => row.slice(size))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function cleared(rows: Mat, column: number): Mat {
  const size = (index: number): number => Math.abs(at(rows, index, column))
  const largest = rows.reduce((best, _, i) => (i > column && size(i) > size(best) ? i : best), column)
  const pivot = at(rows, largest, column)
  const chosen = (rows[largest] ?? []).map((v) => v / pivot)
  const others = rows.map((row, i) => (i === largest ? (rows[column] ?? row) : row))
  return others.map((row, i) => {
    if (i === column) return chosen
    const share = row[column] ?? 0
    return row.map((v, j) => v - share * (chosen[j] ?? 0))
  })
}
