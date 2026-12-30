import { z } from 'zod'
import { LETTERS } from '@/config/limits'
import { FOOD_ICONS, type FoodIcon } from '@/domain/foodIcons'
import { clock, mealId } from './checks'
import { own, type Specs } from './define'

export const MEAL_NAMES = {
  breakfast: { en: 'Breakfast', fr: 'Petit-déjeuner' },
  lunch: { en: 'Lunch', fr: 'Déjeuner' },
  dinner: { en: 'Dinner', fr: 'Dîner' },
  snacks: { en: 'Snacks', fr: 'En-cas' },
}

export const MOST_MEALS = 10

const meal = z.object({
  id: mealId,
  name: z.string().trim().min(1).max(LETTERS.mealSlot),
  from: clock.optional(),
  icon: z.enum(FOOD_ICONS).optional(),
})

const GLASS = { kind: 'auto', default: null, min: 30, max: 2000, step: 10, unit: 'ml' } as const

interface Meal {
  id: string
  name: string
  from?: string
  icon?: FoodIcon
}

const haveOwnIds = (meals: Meal[]): boolean => new Set(meals.map(({ id }) => id)).size === meals.length

export const MEALS = {
  mealSlots: own<Meal[]>({
    default: Object.entries(MEAL_NAMES).map(([id, { en }]) => ({ id, name: en })),
    check: z.array(meal).min(1).max(MOST_MEALS).refine(haveOwnIds, 'Meal slot ids must be unique'),
  }),
  dayStartHour: { kind: 'number', default: 0, min: 0, max: 6, step: 1, whole: true },
  weekStart: { kind: 'choice', options: ['monday', 'saturday', 'sunday'], default: 'monday' },
  glassSmall: GLASS,
  glassLarge: GLASS,
} as const satisfies Specs
