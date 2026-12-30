import { clamp } from '@/domain/numbers'
import { bordersOf, placeAt } from './bandLayout'
import { limitsOf, type MealBand, withBorder, withMoved } from '@/features/you/meals/mealBands'
import { SNAP } from '@/features/you/meals/mealBands.const'
import { PER_MINUTE } from './MealDay.const'

export interface Pull {
  kind: 'border' | 'meal'
  index: number
  /** as the finger found them */
  start: MealBand[]
  /** px it has gone; null while it only rests there */
  by: number | null
}

export interface Pulled {
  bands: MealBand[]
  /** the border that is held, or the id of the meal that is */
  border: number | null
  meal: string | null
  /** px: how far the whole day is moved, and where the lifted meal is */
  shift: number
  top: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The day as it is while something in it is held.
export function pulled({ kind, index, start, by }: Pull, dayStart: number): Pulled {
  const isBorder = kind === 'border'
  const held = { border: isBorder ? index : null, meal: isBorder ? null : (start[index]?.id ?? null) }
  const top = (bordersOf(start)[index] ?? 0) + (by ?? 0)
  if (by === null) return { bands: start, ...held, shift: 0, top }
  if (!isBorder) return { bands: withMoved(start, index, placeAt(start, index, top)), ...held, shift: 0, top }
  const bands = borderBy(start, index, by / PER_MINUTE, dayStart)
  // the first border moves the day, so that it stays under the finger
  const shift = index ? 0 : ((bands[0]?.at ?? 0) - (start[0]?.at ?? 0)) * PER_MINUTE
  return { bands, ...held, shift, top: 0 }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One border so many minutes further, as far as its neighbours let it.
export function borderBy(start: MealBand[], index: number, minutes: number, dayStart: number): MealBand[] {
  const { from, to } = limitsOf(start, index, dayStart)
  const at = Math.round(((start[index]?.at ?? 0) + minutes) / SNAP) * SNAP
  return withBorder(start, index, clamp(at, from, to))
}
