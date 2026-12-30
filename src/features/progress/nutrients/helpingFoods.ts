import type { NutrientSources } from '@/contracts/nutrients'
import { foodName } from '@/page/format/foodName'

const FEW = 2

export function helpingFoods({ mine, catalogue }: NutrientSources, locale: string): string {
  const names = mine.length ? mine.map(({ name }) => name) : catalogue.map((food) => foodName(food, locale))
  return names.slice(0, FEW).join(', ')
}
