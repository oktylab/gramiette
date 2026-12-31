import { LETTERS } from '@/shared/config/foods/limits'
import type { NormalizedFood } from '@/backend/schemas/foods/normalizedFood'
import { PackedFood } from '../schemas/packedFood'
import type { NutrientValues } from '@/shared/schemas/nutrients/nutrientMap'
import { groupIn, readValues } from './columns'
import { likelyDensity, tableFood } from './tableFood'
import type { TableSettings } from './tableSettings'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type ReadFood = (raw: unknown) => NormalizedFood | null

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Ways {
  groupOf?: (food: PackedFood) => string | undefined
  read?: (food: PackedFood) => NutrientValues
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function packedTable({ id, published, columns, groups }: TableSettings, ways: Ways = {}): ReadFood {
  const { groupOf = (food) => food.group, read = (food) => readValues(columns, food.values) } = ways
  return (raw) => {
    const food = PackedFood.parse(raw)
    const values = read(food)
    if (values.nutrients.energy === undefined) return null
    const { en, fr, de, nb, sv, link, icon } = food
    const names = Object.entries({ en, fr, de, nb, sv }).flatMap(([language, name]): [string, string][] =>
      name ? [[language, name.slice(0, LETTERS.foodName)]] : [],
    )
    const density = Number(food.density)
    return tableFood(id, values, {
      sourceId: food.id,
      name: en.slice(0, LETTERS.foodName),
      names: Object.fromEntries(names),
      category: groupIn(id, groups, groupOf(food)),
      icon,
      density: likelyDensity(density) ? density : null,
      servings: food.portions.map(([label, quantity], i) => ({
        id: `p${i + 1}`,
        label: `1 ${label}`,
        quantity,
        unit: 'g',
      })),
      ...(link ? { sourceUrl: link } : {}),
      ...(food.also && { synonyms: food.also }),
      sourceUpdatedAt: new Date(published),
    })
  }
}
