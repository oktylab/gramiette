// Exact enough that the total of the day stays the same, short enough to read.
const DIGITS = 4

export function unpackedAmount(amount: number, share: number): number {
  return Number((amount * share).toPrecision(DIGITS))
}
