const TEN = 10
const QUARTER = 0.25
// Of a power of ten: the steps a person counts in.
const STEPS = [1, 2, TEN * QUARTER, TEN / 2, TEN]
const TICKS = 3
// Decimals are not exact: a number this close to a round one is that number.
const NEAR = 1e-9
const ALMOST_ALL = 1.0001
const DIGITS = 12

// At most `count` + 1 round numbers from min to max.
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
