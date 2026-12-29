import { z } from 'zod'
import { LETTERS } from '@/config/letters'
import { MEAL_NAMES } from '@/config/mealNames'
import { clock, mealId, switched, whole } from './checks'
import { own, type Specs } from './define'

interface Meal {
  id: string
  name: string
  /** when it begins */
  from?: string
}

interface MealShares {
  enabled: boolean
  /** by meal */
  pct: Record<string, number>
}

export const MOST_MEALS = 10
const MOST_SHARES = 12
const meal = z.object({ id: mealId, name: z.string().trim().min(1).max(LETTERS.mealSlot), from: clock.optional() })
const haveOwnIds = (meals: Meal[]): boolean => new Set(meals.map(({ id }) => id)).size === meals.length

const GLASS = { kind: 'auto', default: null, min: 30, max: 2000, step: 10, unit: 'ml' } as const

export const MEALS = {
  mealSlots: own<Meal[]>({
    default: Object.entries(MEAL_NAMES).map(([id, { en }]) => ({ id, name: en })),
    check: z.array(meal).min(1).max(MOST_MEALS).refine(haveOwnIds, 'Meal slot ids must be unique'),
  }),
  /** the hour a new day starts at: what is logged before it counts for the day before */
  dayStartHour: { kind: 'number', default: 0, min: 0, max: 6, step: 1, whole: true },
  weekStart: { kind: 'choice', options: ['monday', 'saturday', 'sunday'], default: 'monday' },
  glassSmall: GLASS,
  glassLarge: GLASS,
  /** how much of the day's energy each meal gets, in percent */
  mealSplit: own<MealShares>({
    default: { enabled: false, pct: {} },
    check: switched({
      pct: z
        .record(z.string().max(32), whole(0, 100))
        .refine((shares) => Object.keys(shares).length <= MOST_SHARES, `At most ${MOST_SHARES} meals`),
    }),
  }),
} as const satisfies Specs
