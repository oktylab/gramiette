const STEPS: Partial<Record<string, number>> = { g: 10, ml: 10, kg: 0.1, l: 0.1 }

// How much one tap on the plus of an amount adds: half of whatever else is counted.
export function stepFor(unit: string): number {
  return STEPS[unit] ?? 0.5
}
