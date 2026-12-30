const TEN = 10

const QUARTER = 0.25

const STEPS = [1, 2, TEN * QUARTER, TEN / 2, TEN]

const TICKS = 3

const NEAR = 1e-9

const ALMOST_ALL = 1.0001

const DIGITS = 12

const AIR = 0.08

const FLAT = 0.1

export interface ValueAxis {
  min: number
  max: number
  ticks: number[]
  isBlank?: boolean
}

interface Options {
  zero?: boolean | undefined
  least?: number | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function niceTicks(min: number, max: number, count = TICKS): number[] {
  if (!(max > min)) return [min]
  const wanted = (max - min) / count
  const power = TEN ** Math.floor(Math.log10(wanted))
  const factor = STEPS.find((one) => wanted <= one * power * ALMOST_ALL) ?? Math.max(...STEPS)
  const step = factor * power
  const first = Math.ceil(min / step - NEAR)
  const last = Math.floor(max / step + NEAR)
  return Array.from({ length: last - first + 1 }, (_, i) => Number(((first + i) * step).toPrecision(DIGITS)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
