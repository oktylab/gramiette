import { DRINKS_SLOT, type FoodAmount, type LightEntry } from '@/domain/entries'
import type { NutrientFlags, NutrientMap } from '@/domain/nutrients'
import { nutrientsFor, type NutrientTotals, sumNutrients } from '@/rules/nutrients/amounts'

interface Counted {
  nutrients: NutrientMap
  nutrientFlags: NutrientFlags
}

interface EntryNumbers extends Pick<LightEntry, 'nutrients' | 'equivalentQuantity' | 'equivalentUnit'> {
  nutrientFlags: NutrientFlags
}

export interface Slot {
  id: string
  name: string
}

interface Meal<Entry> extends Slot {
  entries: Entry[]
  subtotal: NutrientTotals
}

export const totalsOf = (list: Counted[]): NutrientTotals =>
  sumNutrients(list.map(({ nutrients, nutrientFlags }) => ({ nutrients, flags: nutrientFlags })))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function entryNumbers(snapshot: FoodAmount['snapshot'], logged: Omit<FoodAmount, 'snapshot'>): EntryNumbers {
  const { nutrients, flags, equivalent } = nutrientsFor(snapshot, logged)
  const { quantity = null, unit = null } = equivalent ?? {}
  return { nutrients, nutrientFlags: flags, equivalentQuantity: quantity, equivalentUnit: unit }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
