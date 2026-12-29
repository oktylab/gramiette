// "+0.4 kg", "−0.4 kg": a true minus, as wide as the plus.
export function signed(value: number, text: (size: number) => string): string {
  if (value === 0) return text(0)
  return `${value > 0 ? '+' : '−'}${text(Math.abs(value))}`
}
