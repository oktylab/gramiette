import { createHash } from 'node:crypto'
import type { NormalizedFood } from '@/backend/schemas/foods/normalizedFood'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function shippedText(foods: NormalizedFood[]): { text: string; version: string } {
  const text = linesOf(foods).join('\n')
  return { text, version: createHash('sha256').update(text).digest('hex').slice(0, 16) }
}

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
