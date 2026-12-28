import type { FoodSnapshot, Portion } from '@/domain/food'
import { isMassUnit, isVolumeUnit, MASS_UNITS, VOLUME_UNITS } from '@/domain/units'

export interface Measured {
  quantity: number
  unit: 'g' | 'ml'
}

// "2 capsules" may be all that a label says.
export type PortionSize = Measured | { quantity: number; unit: 'serving' }

type Packed = Partial<Pick<FoodSnapshot, 'servings' | 'packageQuantity'>>

// Null when nothing tells how much it is.
export function portionSize({ servings = [], packageQuantity }: Packed, { amount, unit }: Portion): PortionSize | null {
  if (isMassUnit(unit)) return { quantity: amount * MASS_UNITS[unit], unit: 'g' }
  if (isVolumeUnit(unit)) return { quantity: amount * VOLUME_UNITS[unit], unit: 'ml' }
  const one = unit === 'package' ? packageQuantity : servings.find(({ id }) => unit === `serving:${id}`)
  return one ? { quantity: amount * one.quantity, unit: one.unit } : null
}
