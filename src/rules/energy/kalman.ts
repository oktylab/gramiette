import { square } from '@/domain/numbers'

export type Vec = number[]
export type Mat = number[][]

export interface Estimate {
  /** the best value of each state */
  mean: Vec
  /** how unsure it is, and how the doubts go together */
  cov: Mat
}

export interface Reading {
  /** how much of each state the instrument sees */
  of: Vec
  value: number
  variance: number
}

export interface Step {
  /** how the day before turned into this one, empty on the first day */
  motion: Mat
  /** what the day before let one expect */
  expected: Estimate
  /** what was known in the evening */
  known: Estimate
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function at(matrix: Mat, row: number, column: number): number {
  return matrix[row]?.[column] ?? 0
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One step forward in time: `moved` is added to the states, `noise` to their variances.
export function predict({ mean, cov }: Estimate, motion: Mat, moved: Vec, noise: Vec): Estimate {
  const spread = multiply(multiply(motion, cov), transpose(motion))
  return {
    mean: motion.map((row, i) => row.reduce((sum, share, j) => sum + share * (mean[j] ?? 0), moved[i] ?? 0)),
    cov: spread.map((row, i) => row.map((value, j) => value + (i === j ? (noise[i] ?? 0) : 0))),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A reading far off what the model can explain counts for less.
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
// One standard deviation of a sum of states, each taken `shares` times.
export function doubtOf({ cov }: Estimate, shares: Vec): number {
  const variance = shares.reduce(
    (sum, a, i) => sum + shares.reduce((inner, b, j) => inner + a * b * at(cov, i, j), 0),
    0,
  )
  return Math.sqrt(Math.max(0, variance))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Every past day seen again with what came after it (Rauch, Tung and Striebel). The last day does not change. Only the
// first `states` of them are looked back on.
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
// Gauss and Jordan: the matrix beside the identity, and step by step the identity moves to its left.
function invert(matrix: Mat): Mat {
  const size = matrix.length
  let rows = matrix.map((row, i) => {
    const identity = row.map((_, j) => (i === j ? 1 : 0))
    // a hair on the diagonal keeps a state that is switched off (sd 0) from dividing by zero
    return [...row.map((v, j) => (i === j ? v + 1e-9 : v)), ...identity]
  })
  for (let i = 0; i < size; i++) rows = cleared(rows, i)
  return rows.map((row) => row.slice(size))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// This column holds 1 in its own row and 0 in every other one.
function cleared(rows: Mat, column: number): Mat {
  const size = (index: number): number => Math.abs(at(rows, index, column))
  const largest = rows.reduce((best, _, i) => (i > column && size(i) > size(best) ? i : best), column)
  const pivot = at(rows, largest, column)
  const chosen = (rows[largest] ?? []).map((v) => v / pivot)
  // the row that stood in the place of the chosen one moves to where that one was
  const others = rows.map((row, i) => (i === largest ? (rows[column] ?? row) : row))
  return others.map((row, i) => {
    if (i === column) return chosen
    const share = row[column] ?? 0
    return row.map((v, j) => v - share * (chosen[j] ?? 0))
  })
}
