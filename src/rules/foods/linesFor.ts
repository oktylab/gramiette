const LINES: Partial<Record<string, { step: number; ten: number }>> = {
  g: { step: 5, ten: 10 },
  ml: { step: 5, ten: 10 },
  kg: { step: 0.05, ten: 10 },
  l: { step: 0.05, ten: 10 },
}
const QUARTERS = { step: 0.25, ten: 4 }

// The lines of the ruler under an amount: finer than what one tap on the plus adds, and quarters of whatever is counted.
export function linesFor(unit: string): { step: number; ten: number } {
  return LINES[unit] ?? QUARTERS
}
