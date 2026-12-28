import type { SupplementSnapshot } from '@/domain/supplements'

interface Taken {
  date: string
  servings: number
  snapshot: Pick<SupplementSnapshot, 'ingredients'>
}

export interface IngredientSeries {
  name: string
  unit: string
  byDate: Record<string, number>
}

// What a powder holds beside the reason it is taken.
const BESIDE_THE_POINT = ['energy', 'carbohydrate', 'fat', 'sugars', 'cholesterol']

export function takenByIngredient(intakes: Taken[]): IngredientSeries[] {
  const series = new Map<string, IngredientSeries>()
  for (const { date, servings, snapshot } of intakes)
    for (const { name, amount, unit, amountBasis, nutrientCode } of snapshot.ingredients) {
      if (amount === null || !unit) continue
      if (amountBasis === 'nutrient' && BESIDE_THE_POINT.includes(nutrientCode ?? '')) continue
      const key = `${name}|${unit}`
      const known: IngredientSeries = series.get(key) ?? { name, unit, byDate: {} }
      known.byDate[date] = (known.byDate[date] ?? 0) + amount * servings
      series.set(key, known)
    }
  return [...series.values()]
}
