import type { SheetFood } from '@/components/food'
import { sourceOf } from '@/config/foodSources'
import type { T } from '@/i18n'

const OWN = {
  recipe: 'food.source.recipe',
  user: 'food.source.you',
  custom: 'food.source.you',
  average: 'food.source.average',
} as const

export function sourceName({ source, attribution }: SheetFood, t: T): string {
  const table = sourceOf(source)
  if (table) return table.name
  // Imported from a file: its name stands in front of the rest.
  if (source === 'csv') return attribution?.split(': ')[0] ?? ''
  const own = Object.entries(OWN).find(([id]) => id === source)?.[1]
  return t(own ?? 'food.source.typical')
}
