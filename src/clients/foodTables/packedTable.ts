import { z } from 'zod'
import type { FoodTableId } from '@/config/foodSources'
import { DENSITY } from '@/config/foods'
import { LETTERS } from '@/config/letters'
import type { NormalizedFood } from '@/domain/food'
import { FOOD_ICONS } from '@/domain/foodIcons'
import { type Columns, readValues, type Values } from './columns'
import { type Groups, groupIn } from './groups'
import { tableFood } from './tableFood'

export type ReadFood = (raw: unknown) => NormalizedFood | null

// A row as tooling/build packs it: values by the publisher's own column names, written the way the publisher writes them.
const PackedFood = z.object({
  id: z.string(),
  en: z.string(),
  fr: z.string().optional(),
  /** its name in the language of the table, which finds it too */
  de: z.string().optional(),
  nb: z.string().optional(),
  sv: z.string().optional(),
  /** other names it goes by */
  also: z.array(z.string()).optional(),
  group: z.string().optional(),
  icon: z.enum(FOOD_ICONS),
  /** g per ml */
  density: z.string().optional(),
  /** what a portion weighs, in g */
  portions: z.array(z.tuple([z.string(), z.number()])).default([]),
  link: z.string().optional(),
  values: z.record(z.string(), z.string()).default({}),
})
export type PackedFood = z.infer<typeof PackedFood>

export interface PackedTable {
  id: FoodTableId
  /** the day of the version */
  published: string
  columns: Columns
  groups: Groups
  /** what the table calls the group of a food, when it is not in the column for it */
  groupOf?: (food: PackedFood) => string | undefined
  /** for what the columns alone do not say */
  read?: (food: PackedFood) => Values
}

// The reader answers null for a food without a known energy value: it could not be counted.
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
