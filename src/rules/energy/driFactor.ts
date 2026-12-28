import { bySex } from './body'
import { activityLevel, type Person, restingEnergy } from './burn'
import type { EnergyConfig } from '@/config/settings/energy'

const ADULT = 19

// The activity categories of the 2023 Dietary Reference Intakes.
type Category = 'inactive' | 'lowActive' | 'active' | 'veryActive'

interface Weights {
  base: number
  age: number
  height: number
  weight: number
}

// The total energy of adults, 2023 Dietary Reference Intakes.
const DRI_2023: Record<Category, Record<'male' | 'female', Weights>> = {
  inactive: {
    male: { base: 753.07, age: -10.83, height: 6.5, weight: 14.1 },
    female: { base: 584.9, age: -7.01, height: 5.72, weight: 11.71 },
  },
  lowActive: {
    male: { base: 581.47, age: -10.83, height: 8.3, weight: 14.94 },
    female: { base: 575.77, age: -7.01, height: 6.6, weight: 12.14 },
  },
  active: {
    male: { base: 1004.82, age: -10.83, height: 6.52, weight: 15.91 },
    female: { base: 710.25, age: -7.01, height: 6.54, weight: 12.34 },
  },
  veryActive: {
    male: { base: -517.88, age: -10.83, height: 15.61, weight: 19.11 },
    female: { base: 511.83, age: -7.01, height: 9.07, weight: 12.56 },
  },
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A first estimate could once come from the DRI equations of 2023 instead of the activity level. The factor that
// gives the same burn, null for whom those equations never counted.
export function driFactor(person: Person, cfg: EnergyConfig): number | null {
  if (person.age < ADULT) return null
  return dri2023(person, activityLevel(person, cfg)) / restingEnergy(person, cfg.resting).kcal
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function dri2023(person: Person, pal: number): number {
  const equations = DRI_2023[categoryOf(pal)]
  return bySex(person, (sex) => {
    const { base, age, height, weight } = equations[sex]
    return base + age * person.age + height * person.heightCm + weight * person.weightKg
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function categoryOf(pal: number): Category {
  if (pal < 1.53) return 'inactive'
  if (pal < 1.68) return 'lowActive'
  return pal < 1.85 ? 'active' : 'veryActive'
}
