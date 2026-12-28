import type { EnergySettings } from '@/config/settings/energy'
import type { User } from '@/contracts/profile'

export const MATHS_GROUPS = ['burn', 'targets', 'checkin'] as const

// In the order of their page.
export const MATHS = {
  burn: ['resting', 'useWaist'],
  targets: ['floorMale', 'floorFemale', 'maxDeficit', 'onChange', 'proteinBasis', 'proteinPerKg', 'fatPerKg'],
  checkin: ['checkInEvery', 'holdEarly', 'logCheck', 'lowDayShare'],
} as const satisfies Record<(typeof MATHS_GROUPS)[number], (keyof EnergySettings)[]>

// The least energy a day that counts for this person; both, when the maths takes the average of the two.
export function floorsOf({ sex, calcAs }: Pick<User, 'sex' | 'calcAs'>): ('floorMale' | 'floorFemale')[] {
  const formula = sex === 'other' ? calcAs : sex
  if (formula === 'male') return ['floorMale']
  return formula === 'female' ? ['floorFemale'] : ['floorMale', 'floorFemale']
}
