import { z } from 'zod'
import { ACCENT_IDS, DEFAULT_ACCENT } from '@/config/accent'
import { type Overview, overviewToKeep } from '@/config/overviewLayout'
import { listOf } from './checks'
import { own, type Specs } from './define'

export const SCREENS = {
  accent: { kind: 'choice', options: ACCENT_IDS, default: DEFAULT_ACCENT },
  /** off for who tracks food and feels better without that number */
  showCalories: { kind: 'toggle', default: true },
  overview: own<Overview | null>({
    default: null,
    check: z
      .object({ more: listOf(120, 40) })
      .transform(overviewToKeep)
      .nullable(),
  }),
  showMicronutrients: own<string[]>({
    default: ['sodium', 'potassium', 'calcium', 'magnesium', 'iron', 'zinc', 'vitamin_c', 'vitamin_d'],
    check: listOf(20, 40),
  }),
} as const satisfies Specs
