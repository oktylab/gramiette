import type { NutrientCode } from '@/domain/nutrients'
import type { HistoryDay } from './historyDay'

// What a day brought of a nutrient: its food and the supplements that count. Not known when no food of it says.
export function eatenOf(
  { food, supplements }: Pick<HistoryDay, 'food' | 'supplements'>,
  code: NutrientCode,
): number | undefined {
  const fromFood = food[code]
  return fromFood === undefined ? undefined : fromFood + (supplements[code] ?? 0)
}
