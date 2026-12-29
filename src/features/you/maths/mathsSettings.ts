import type { EnergySettings } from '@/config/settings/energy'

export const MATHS_GROUPS = ['burn', 'targets', 'checkin'] as const

// In the order of their page.
export const MATHS = {
  burn: ['resting'],
  targets: ['proteinBasis', 'proteinPerKg', 'fatPerKg'],
  checkin: ['checkInEvery'],
} as const satisfies Record<(typeof MATHS_GROUPS)[number], (keyof EnergySettings)[]>
