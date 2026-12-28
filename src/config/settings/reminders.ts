import { z } from 'zod'
import { clock, mealId, switched, whole } from './checks'
import { own, type OwnSpec, type Specs } from './define'

interface AtTime {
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
const dailyAt = (time: string): OwnSpec<AtTime> => own({ default: { enabled: false, time }, check: atTime })

export const REMINDERS = {
  waterReminders: own<Hours & { everyMin: number }>({
    default: { enabled: false, from: '09:00', to: '21:00', everyMin: 120 },
    check: switched({ from: clock, to: clock, everyMin: whole(30, 360) }),
  }),
  supplementReminders: { kind: 'toggle', default: false },
  logReminder: dailyAt('20:00'),
  /** by meal; that of a meal which was removed says nothing */
  mealReminders: own<Record<string, AtTime>>({
    default: {},
    check: z
      .record(mealId, atTime)
      .refine((byMeal) => Object.keys(byMeal).length <= MOST_MEALS, `At most ${MOST_MEALS} meals`),
  }),
  weighInReminder: dailyAt('07:00'),
  proteinNudge: dailyAt('19:00'),
  /** the week in three numbers, on its last evening */
  weeklySummary: { kind: 'toggle', default: false },
  /** when nothing may remind; it may go over midnight */
  quietHours: own<Hours>({
    default: { enabled: false, from: '22:00', to: '07:00' },
    check: switched({ from: clock, to: clock }),
  }),
} as const satisfies Specs
