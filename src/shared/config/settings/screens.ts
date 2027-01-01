import { z } from 'zod'
import { ACCENT_IDS } from '@/shared/enums/accents'
import { DEFAULT_ACCENT } from './accents'
import { own, type Specs } from '@/shared/utils/defineSettings'
import { type KeptOverview, overviewToKeep } from '@/shared/utils/overview'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const SCREENS = {
  accent: { kind: 'choice', options: ACCENT_IDS, default: DEFAULT_ACCENT },
  showCalories: { kind: 'toggle', default: true },
  overview: own<KeptOverview | null>({
    default: null,
    check: z
      .object({ more: z.array(z.string().max(40)).max(120) })
      .transform(overviewToKeep)
      .nullable(),
  }),
  showMicronutrients: own<string[]>({
    default: ['sodium', 'potassium', 'calcium', 'magnesium', 'iron', 'zinc', 'vitamin_c', 'vitamin_d'],
    check: z.array(z.string().max(40)).max(20),
  }),
} as const satisfies Specs
