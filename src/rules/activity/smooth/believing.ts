import type { Matrix } from './Matrix'

export interface Belief {
  state: number[]
  doubt: Matrix
}

export interface Kept {
  expected: Belief
  known: Belief
  moved: Matrix
}

interface Tells {
  weights: number[]
  value: number
  variance: number
}

interface Surprise {
  off: number
  spread: number
}

export const squared = (value: number): number => value * value

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function surpriseOf({ state, doubt }: Belief, { weights, value, variance }: Tells): Surprise {
  const gain = doubt.times(weights)
  return {
    off: value - weights.reduce((sum, weight, i) => sum + weight * (state[i] ?? 0), 0),
    spread: variance + weights.reduce((sum, weight, i) => sum + weight * (gain[i] ?? 0), 0),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function told(before: Belief, tells: Tells, odd: number): Belief {
  const { state, doubt } = before
  const { off, spread } = surpriseOf(before, tells)
  const gain = doubt.times(tells.weights)
  const total = Math.max(spread, squared(off / odd))
  return { state: state.map((one, i) => one + ((gain[i] ?? 0) * off) / total), doubt: doubt.less(gain, total) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function lookedBack(kept: Kept[]): number[][] {
  let later = kept.at(-1)?.known.state ?? []
  const states: number[][] = []
  for (let i = kept.length - 1; i >= 0; i--) {
    const [now, next] = [kept[i], kept[i + 1]]
    if (!now) break
    if (next) {
      const surprise = later.map((value, k) => value - (next.expected.state[k] ?? 0))
      const by = now.known.doubt.times(next.moved.turnedTimes(next.expected.doubt.solve(surprise)))
      later = now.known.state.map((value, k) => value + (by[k] ?? 0))
    }
    states.push(later)
  }
  return states.toReversed()
}
