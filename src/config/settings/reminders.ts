import { z } from 'zod'
import { clock, mealId, switched, whole } from './checks'
import { own, type Specs } from './define'

// A reminder at a time of its own.
export interface AtTime {
  enabled: boolean
  time: string
}

interface Hours {
  enabled: boolean
  from: string
  to: string
}

const MOST_MEALS = 20
const atTime = switched({ time: clock })

export const REMINDERS = {
  waterReminders: own<Hours & { everyMin: number }>({
    default: { enabled: false, from: '09:00', to: '21:00', everyMin: 120 },
    check: switched({ from: clock, to: clock, everyMin: whole(30, 360) }),
  }),
  /** by meal; that of a meal which was removed says nothing */
  mealReminders: own<Record<string, AtTime>>({
    default: {},
    check: z
      .record(mealId, atTime)
      .refine((byMeal) => Object.keys(byMeal).length <= MOST_MEALS, `At most ${MOST_MEALS} meals`),
  }),
  weighInReminder: own<AtTime>({ default: { enabled: false, time: '07:00' }, check: atTime }),
} as const satisfies Specs
