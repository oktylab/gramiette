import type { NutrientMap } from '@/domain/nutrients'
import { DRINKS_SLOT } from './water'

// Ours: often enough to call it a habit, and at most two so that the meal stays readable.
const LEAST_TIMES = 3
const LEAST_SHARE = 0.5
const MOST_OFFERED = 2

interface Logged {
  date: string
  mealSlot: string
  foodId: string
  name: string
  amount: number
  unit: string
  nutrients: NutrientMap
}

interface Companion {
  foodId: string
  name: string
  amount: number
  unit: string
  energy: number | null
  with: string
}

interface Habit {
  foodId: string
  share: number
  with: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The coffee that comes with the toast: foods that keep showing up in the same meal as something already in it, each
// in the amount logged last.
export function companionsOf(today: Logged[], past: Logged[]): Record<string, Companion[]> {
  const meals = foodsPerMeal(past)
  const latest = latestOfEach(past)
  const offered: Record<string, Companion[]> = {}
  for (const [mealSlot, eaten] of Map.groupBy(today, (entry) => entry.mealSlot)) {
    if (mealSlot === DRINKS_SLOT) continue
    const list = habitsWith(eaten, meals).flatMap((habit) => {
      const last = latest.get(habit.foodId)
      return last ? [toCompanion(last, habit)] : []
    })
    if (list.length > 0) offered[mealSlot] = list
  }
  return offered
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function foodsPerMeal(past: Logged[]): Set<string>[] {
  const eaten = past.filter(({ mealSlot }) => mealSlot !== DRINKS_SLOT)
  const meals = Map.groupBy(eaten, ({ date, mealSlot }) => `${date}|${mealSlot}`)
  return [...meals.values()].map((meal) => new Set(meal.map(({ foodId }) => foodId)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function latestOfEach(past: Logged[]): Map<string, Logged> {
  const latest = new Map<string, Logged>()
  for (const entry of past) {
    if (entry.mealSlot === DRINKS_SLOT) continue
    const known = latest.get(entry.foodId)
    if (!known || known.date <= entry.date) latest.set(entry.foodId, entry)
  }
  return latest
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function habitsWith(eaten: Logged[], meals: Set<string>[]): Habit[] {
  const here = new Set(eaten.map(({ foodId }) => foodId))
  const best = new Map<string, Habit>()
  for (const { foodId: anchor, name } of eaten) {
    const withAnchor = meals.filter((meal) => meal.has(anchor))
    for (const [foodId, times] of timesEaten(withAnchor)) {
      const share = times / withAnchor.length
      const isHabit = times >= LEAST_TIMES && share >= LEAST_SHARE && !here.has(foodId)
      if (isHabit && share > (best.get(foodId)?.share ?? 0)) best.set(foodId, { foodId, share, with: name })
    }
  }
  return [...best.values()].sort((a, b) => b.share - a.share).slice(0, MOST_OFFERED)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function timesEaten(meals: Set<string>[]): Map<string, number> {
  const times = new Map<string, number>()
  for (const meal of meals) for (const foodId of meal) times.set(foodId, (times.get(foodId) ?? 0) + 1)
  return times
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function toCompanion({ foodId, name, amount, unit, nutrients }: Logged, habit: Habit): Companion {
  return { foodId, name, amount, unit, energy: nutrients.energy ?? null, with: habit.with }
}
