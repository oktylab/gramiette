import { plainText } from '@/domain/plainText'

interface Slot {
  id: string
  name: string
}

// Ours: what the meals of a usual day hold.
const MAIN = { breakfast: 0.25, lunch: 0.3, dinner: 0.3 }
const LEAST = 0.05

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How much of a day this meal usually is. A snack or a meal of the person's own gets what the main meals leave,
// shared with the others of its kind.
export function mealShare(slot: Slot, slots: Slot[]): number {
  const main = mainMeal(slot)
  if (main) return MAIN[main]
  const mains = new Set(slots.flatMap((other) => mainMeal(other) ?? []))
  const left = 1 - [...mains].reduce((sum, meal) => sum + MAIN[meal], 0)
  const others = slots.filter((other) => !mainMeal(other)).length || 1
  return Math.max(LEAST, left / others)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Told by the id or the name, in either language of the app.
function mainMeal({ id, name }: Slot): keyof typeof MAIN | null {
  const words = plainText(`${id} ${name}`)
  if (/breakfast|petit|dejeuner du matin/.test(words)) return 'breakfast'
  if (/lunch|dejeuner/.test(words)) return 'lunch'
  if (/dinner|supper|diner|souper/.test(words)) return 'dinner'
  return null
}
