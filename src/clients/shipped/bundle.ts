import { z } from 'zod'
import { FOOD_TABLE_IDS, type FoodTableId } from '@/config/foodSources'
import type { NormalizedFood } from '@/domain/food'

export const ShippedVersions = z.partialRecord(z.enum(FOOD_TABLE_IDS), z.string())

export const VERSIONS_FILE = 'catalogue.json'

export type ShippedVersions = z.infer<typeof ShippedVersions>

export const tableFile = (table: FoodTableId): string => `${table}.bundle`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function linesOf(foods: NormalizedFood[]): string[] {
  const written = foods.map(
    (food) => new Map(Object.entries(food).map(([key, value]) => [key, JSON.stringify(value ?? null)])),
  )
  const keys = [...new Set(written.flatMap((food) => [...food.keys()]))].toSorted((a, b) => (a < b ? -1 : 1))
  const textOf = (food: Map<string, string>, key: string): string => food.get(key) ?? 'null'
  const shared = new Map(keys.map((key) => [key, commonest(written.map((food) => textOf(food, key)))]))
  const line = (parts: [string, string][]): string => `{${parts.map(([key, text]) => `"${key}":${text}`).join(',')}}`
  return [
    line([...shared]),
    ...written.map((food) =>
      line(
        keys.flatMap((key): [string, string][] => {
          const text = textOf(food, key)
          return text === shared.get(key) ? [] : [[key, text]]
        }),
      ),
    ),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function commonest(texts: string[]): string {
  const times = new Map<string, number>()
  for (const text of texts) times.set(text, (times.get(text) ?? 0) + 1)
  return [...times].toSorted(([, a], [, b]) => b - a)[0]?.[0] ?? 'null'
}
