import { mean } from '@/domain/numbers'
import type { NutrientCode, NutrientMap } from '@/domain/nutrients'

interface Eaten {
  foodId: string | null
  name: string
  nutrients: NutrientMap
}

export interface OwnSource {
  name: string
  foodId: string | null
  /** what one of the person's usual portions brings */
  perPortion: number
  times: number
}

export function ownSources(code: NutrientCode, eaten: Eaten[], most: number): OwnSource[] {
  const portions = new Map<string, { food: Pick<OwnSource, 'name' | 'foodId'>; amounts: number[] }>()
  for (const { foodId, name, nutrients } of eaten) {
    const amount = nutrients[code]
    // a food without an id is told apart by its name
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
