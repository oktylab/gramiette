import { niceTicks } from './niceTicks'

export interface ValueAxis {
  min: number
  max: number
  ticks: number[]
  /** nothing to measure yet: the lines are there without their values */
  isBlank?: boolean
}

interface Options {
  /** starts at zero, as columns must; without it the axis hugs the values */
  zero?: boolean | undefined
  /** the smallest height shown, so that a calm week does not look like a storm */
  least?: number | undefined
}

// Of the height, kept free above and below.
const AIR = 0.08
// Of the value: the height of an axis whose values are all the same.
const FLAT = 0.1

export function valueAxis(values: (number | null | undefined)[], { zero = false, least = 0 }: Options = {}): ValueAxis {
  const known = values.filter((value): value is number => Number.isFinite(value))
  if (!known.length) return { min: 0, max: 1, ticks: [0, 1 / 2, 1], isBlank: true }
  const lowest = zero ? Math.min(0, ...known) : Math.min(...known)
  const highest = Math.max(...known)
  const needed = Math.max(least, highest === lowest ? Math.abs(highest) * FLAT || 1 : 0)
  const missing = Math.max(0, needed - (highest - lowest))
  const low = zero ? lowest : lowest - missing / 2
  const high = highest + (zero ? missing : missing / 2)
  const air = (high - low) * AIR
  const min = zero ? low : low - air
  const max = high + air
  return { min, max, ticks: niceTicks(min, max) }
}
