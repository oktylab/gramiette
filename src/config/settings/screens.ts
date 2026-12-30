import { z } from 'zod'
import { ACCENT_IDS, DEFAULT_ACCENT } from '@/config/accent'
import { listOf } from './checks'
import { own, type Specs } from './define'
import { type Overview, overviewToKeep } from './overview'

export const SCREENS = {
  accent: { kind: 'choice', options: ACCENT_IDS, default: DEFAULT_ACCENT },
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
