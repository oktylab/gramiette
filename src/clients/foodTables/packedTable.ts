import { z } from 'zod'
import { DENSITY } from '@/config/foods'
import type { FoodTableId } from '@/config/foodSources'
import { LETTERS } from '@/config/limits'
import type { NormalizedFood } from '@/domain/food'
import { FOOD_ICONS } from '@/domain/foodIcons'
import { type Columns, groupIn, type Groups, readValues, type Values } from './columns'
import { tableFood } from './tableFood'

export type ReadFood = (raw: unknown) => NormalizedFood | null

type PackedFood = z.infer<typeof PackedFood>

const PackedFood = z.object({
  id: z.string(),
  en: z.string(),
  fr: z.string().optional(),
  de: z.string().optional(),
  nb: z.string().optional(),
  sv: z.string().optional(),
  also: z.array(z.string()).optional(),
  group: z.string().optional(),
  icon: z.enum(FOOD_ICONS),
  density: z.string().optional(),
  portions: z.array(z.tuple([z.string(), z.number()])).default([]),
  link: z.string().optional(),
  values: z.record(z.string(), z.string()).default({}),
})

interface PackedTable {
  id: FoodTableId
  published: string
  columns: Columns
  groups: Groups
  groupOf?: (food: PackedFood) => string | undefined
  read?: (food: PackedFood) => Values
}

export function packedTable({ id, published, columns, groups, ...table }: PackedTable): ReadFood {
  const { groupOf = (food) => food.group, read = (food) => readValues(columns, food.values) } = table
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
      density: density > DENSITY.least && density < DENSITY.most ? density : null,
      servings: food.portions.map(([label, quantity], i) => ({
        id: `p${i + 1}`,
        label: `1 ${label}`,
        quantity,
        unit: 'g',
      })),
      ...(link ? { sourceUrl: link } : {}),
      synonyms: food.also,
      sourceUpdatedAt: new Date(published),
    })
  }
}
