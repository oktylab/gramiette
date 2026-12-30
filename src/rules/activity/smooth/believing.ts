import type { Matrix } from './Matrix'

// What is known at one moment: numbers, and how far each may be off, also together with the others.
export interface Belief {
  state: number[]
  doubt: Matrix
}

// One moment, for the way back: what was expected before anything was measured, what is known after it, and how the moment
// before became this one.
export interface Kept {
  expected: Belief
  known: Belief
  moved: Matrix
}

// A measured number: how much of each number of the state is in it, and the square of how far it may be off.
export interface Tells {
  weights: number[]
  value: number
  variance: number
}

// `off`: by how much it differs from what was expected, and `spread`: the square of how much it may.
export interface Surprise {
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
// One number that was measured moves the state by as much as it is surer than what was expected. Within `odd` deviations it is
// believed like that; one that is further off is believed less, and not thrown away.
export function told(before: Belief, tells: Tells, odd: number): Belief {
  const { state, doubt } = before
  const { off, spread } = surpriseOf(before, tells)
  const gain = doubt.times(tells.weights)
  const total = Math.max(spread, squared(off / odd))
  return { state: state.map((one, i) => one + ((gain[i] ?? 0) * off) / total), doubt: doubt.less(gain, total) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What comes later also says something about before: from the last moment back to the first (Rauch, Tung and Striebel).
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
