// Exact enough that the total of the day stays the same, short enough to read.
const DIGITS = 4

export function unpackedAmount(amount: number, share: number): number {
  if (share === 1) return amount
  return Number((amount * share).toPrecision(DIGITS))
}
