import { z } from 'zod'
import { defineSettings, own, type Values } from './define'
import { FOOD } from './food'
import { MEALS } from './meals'
import { NEEDS } from './needs'
import { REMINDERS } from './reminders'
import { SCREENS } from './screens'

// The numbers and switches draw their own rows; the ones made with own() have a page made for them.
export const APP_SETTINGS = defineSettings({
  ...MEALS,
  ...NEEDS,
  ...REMINDERS,
  ...FOOD,
  ...SCREENS,
  /** the setup was finished or skipped */
  onboarded: { kind: 'toggle', default: false },
  /** readings of Health Connect that were deleted here ('weight:2026-12-01'), so that they do not come back */
  healthSkip: own<string[]>({
    default: [],
    check: z.array(z.string().regex(/^(weight|bodyFat):\d{4}-\d{2}-\d{2}$/)).max(2000),
  }),
})

export type UserSettings = Values<typeof APP_SETTINGS.specs>
