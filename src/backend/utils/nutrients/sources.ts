import { hundredths, mean, sum } from '@/shared/utils/numbers'
import type { NutrientCode } from '@/shared/enums/nutrients'
import type { NutrientItem, NutrientSources } from '@/shared/schemas/nutrients/nutrients'
import type { NutrientMap } from '@/shared/schemas/nutrients/nutrientMap'
import type { Amounts } from './eatenAmounts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Eaten {
  foodId: string | null
  name: string
  nutrients: NutrientMap
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ownSources(code: NutrientCode, eaten: Eaten[], most: number): NutrientSources['mine'] {
  const portions = new Map<string, { food: Pick<Eaten, 'name' | 'foodId'>; amounts: number[] }>()
  for (const { foodId, name, nutrients } of eaten) {
    const amount = nutrients[code]
    const key = foodId ?? `n:${name}`
    const { food, amounts } = portions.get(key) ?? { food: { name, foodId }, amounts: [] }
    if (amount !== undefined) portions.set(key, { food, amounts: [...amounts, amount] })
  }
  return [...portions.values()]
    .map(({ food, amounts }) => ({ ...food, perPortion: mean(amounts), times: amounts.length }))
    .filter((source) => source.perPortion > 0)
    .sort((a, b) => b.perPortion - a.perPortion)
    .slice(0, most)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function topSources({ foods }: Amounts): NutrientItem['sources'] {
  const total = sum(foods.map(({ value }) => value))
  const valueOf = new Map<string, number>()
  for (const { name, value } of foods) if (value > 0) valueOf.set(name, (valueOf.get(name) ?? 0) + value)
  return [...valueOf]
    .sort(([, a], [, b]) => b - a)
    .slice(0, 3)
    .map(([name, value]) => ({ name, share: hundredths(value / total) }))
}
