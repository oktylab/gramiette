import type { NutrientTotals } from '@/rules/nutrients/sumNutrients'
import { type Counted, totalsOf } from './dayTotals'
import { DRINKS_SLOT } from './water'

interface Slot {
  id: string
  name: string
}

interface Meal<Entry> extends Slot {
  entries: Entry[]
  subtotal: NutrientTotals
}

// A meal that is no longer set up still shows when something stands in it, under its id.
export function mealsOfDay<Entry extends Counted & { mealSlot: string }>(slots: Slot[], day: Entry[]): Meal<Entry>[] {
  const bySlot = Map.groupBy(day, (entry) => entry.mealSlot)
  const removed = [...bySlot.keys()]
    .filter((id) => id !== DRINKS_SLOT && !slots.some((slot) => slot.id === id))
    .map((id) => ({ id, name: id }))
  return [...slots, ...removed].map(({ id, name }) => {
    const entries = bySlot.get(id) ?? []
    return { id, name, entries, subtotal: totalsOf(entries) }
  })
}
