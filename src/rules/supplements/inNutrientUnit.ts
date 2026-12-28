import { type NutrientCode, unitOf } from '@/domain/nutrients'
import { convertNutrientMass, parseNutrientUnit } from '@/domain/units'

const VITAMIN_D_IU_PER_UG = 40

// "mcg DFE", "mg NE": the unit is before it, and says enough
const EQUIVALENTS = /\s+(dfe|rae|ne|ate)$/

export interface InUnit {
  value: number
  /** from IU, not as the label states it */
  calculated: boolean
}

// An amount as a label writes it, in the unit of the nutrient; null when that is not exact.
export function inNutrientUnit(code: NutrientCode, amount: number, unit: string): InUnit | null {
  const ours = unitOf(code)
  const written = unit.trim().toLowerCase().replace(EQUIVALENTS, '')
  if (written === 'iu') {
    // vitamin D is the only one whose IU do not depend on its form
    if (code !== 'vitamin_d' || ours === 'kcal') return null
    return { value: convertNutrientMass(amount / VITAMIN_D_IU_PER_UG, 'µg', ours), calculated: true }
  }
  const theirs = parseNutrientUnit(written.replace(/[{}]/g, ''))
  if (theirs === null || theirs === 'kj') return null
  if (ours === 'kcal' || theirs === 'kcal') return ours === theirs ? { value: amount, calculated: false } : null
  return { value: convertNutrientMass(amount, theirs, ours), calculated: false }
}
