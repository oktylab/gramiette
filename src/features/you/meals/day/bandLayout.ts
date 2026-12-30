import type { MealBand } from '@/features/you/meals/mealBands'
import { PER_MINUTE } from './MealDay.const'

export const heightOf = ({ length }: MealBand): number => length * PER_MINUTE

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Where every border is, the end of the last meal included.
export function bordersOf(bands: MealBand[]): number[] {
  const tops = [0]
  for (const band of bands) tops.push((tops.at(-1) ?? 0) + heightOf(band))
  return tops
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The place in the day that is nearest to where a lifted meal is held.
export function placeAt(bands: MealBand[], index: number, top: number): number {
  const tops = bordersOf(bands.toSpliced(index, 1))
  const distances = tops.map((place) => Math.abs(place - top))
  return distances.indexOf(Math.min(...distances))
}
