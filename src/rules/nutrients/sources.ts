import { hundredths, mean, sum } from '@/domain/numbers'
import type { NutrientCode, NutrientMap } from '@/domain/nutrients'
import type { Amounts } from './eatenAmounts'

const SHOWN = 3

interface Eaten {
  foodId: string | null
  name: string
  nutrients: NutrientMap
}

interface OwnSource {
  name: string
  foodId: string | null
  perPortion: number
  times: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ownSources(code: NutrientCode, eaten: Eaten[], most: number): OwnSource[] {
  const portions = new Map<string, { food: Pick<OwnSource, 'name' | 'foodId'>; amounts: number[] }>()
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

export interface Source {
  name: string
  share: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function topSources({ foods }: Amounts): Source[] {
  const total = sum(foods.map(({ value }) => value))
  const valueOf = new Map<string, number>()
  for (const { name, value } of foods) if (value > 0) valueOf.set(name, (valueOf.get(name) ?? 0) + value)
  return [...valueOf]
    .sort(([, a], [, b]) => b - a)
    .slice(0, SHOWN)
    .map(([name, value]) => ({ name, share: hundredths(value / total) }))
}
