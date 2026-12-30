import { z } from 'zod'
import { LETTERS } from '@/config/letters'
import { MEAL_NAMES } from '@/config/mealNames'
import { FOOD_ICONS, type FoodIcon } from '@/domain/foodIcons'
import { clock, mealId } from './checks'
import { own, type Specs } from './define'

interface Meal {
  id: string
  name: string
  /** when it begins */
  from?: string
  /** left out as long as the drawing follows the name */
  icon?: FoodIcon
}

export const MOST_MEALS = 10
const meal = z.object({
  id: mealId,
  name: z.string().trim().min(1).max(LETTERS.mealSlot),
  from: clock.optional(),
  icon: z.enum(FOOD_ICONS).optional(),
})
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
} as const satisfies Specs
