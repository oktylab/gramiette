import { hundredths, tenths } from '@/domain/numbers'

const LEAST = 0.05
const WHOLE_FROM = 10

// Rounded like a cook would: whole grams, hundredths of a spoon or a piece.
export function scaleAmount(amount: number, unit: string, factor: number): number {
  const scaled = amount * factor
  if (unit === 'g' || unit === 'ml') return scaled < WHOLE_FROM ? tenths(scaled) : Math.round(scaled)
  return Math.max(LEAST, hundredths(scaled))
}
