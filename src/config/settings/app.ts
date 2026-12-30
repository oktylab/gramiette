import { z } from 'zod'
import { defineSettings, own, type Values } from './define'
import { FOOD } from './food'
import { MEALS } from './meals'
import { NEEDS } from './needs'
import { REMINDERS } from './reminders'
import { SCREENS } from './screens'

export const APP_SETTINGS = defineSettings({
  ...MEALS,
  ...NEEDS,
  ...REMINDERS,
  ...FOOD,
  ...SCREENS,
  onboarded: { kind: 'toggle', default: false },
  healthSkip: own<string[]>({
    default: [],
    check: z.array(z.string().regex(/^(weight|bodyFat):\d{4}-\d{2}-\d{2}$/)).max(2000),
  }),
})

export type UserSettings = Values<typeof APP_SETTINGS.specs>
