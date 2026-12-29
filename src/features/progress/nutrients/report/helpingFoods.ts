import type { NutrientSources } from '@/contracts/nutrients'
import { foodName } from '@/page/format/foodName'

const FEW = 2

// What somebody eats already comes first: more of that is the easiest way. Else the richest there are.
export function helpingFoods({ mine, catalogue }: NutrientSources, locale: string): string {
  const names = mine.length ? mine.map(({ name }) => name) : catalogue.map((food) => foodName(food, locale))
  return names.slice(0, FEW).join(', ')
}
