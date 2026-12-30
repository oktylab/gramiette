import type { SheetFood } from '@/components/food/item/sheetFood'
import { sourceOf } from '@/config/foodSources'
import { asWritten, knownAllergen } from '@/domain/allergens'
import type { T } from '@/i18n'

const OWN = {
  recipe: 'food.source.recipe',
  user: 'food.source.you',
  custom: 'food.source.you',
  average: 'food.source.average',
} as const

type Note = 'food.note.none' | 'food.note.implausible' | 'food.note.energy'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function allergenNames(ids: string[], t: T): string {
  const names = ids.map((id) => {
    const known = knownAllergen(id)
    return known ? t(`allergen.${known}`) : asWritten(id)
  })
  return names.join(', ')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function noteOf({ basis, qualityFlags = [] }: SheetFood): Note | null {
  if (Object.keys(basis.nutrients).length === 0) return 'food.note.none'
  if (qualityFlags.includes('implausible')) return 'food.note.implausible'
  return qualityFlags.includes('energy_inconsistent') ? 'food.note.energy' : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function sourceName({ source, attribution }: SheetFood, t: T): string {
  const table = sourceOf(source)
  if (table) return table.name
  if (source === 'csv') return attribution?.split(': ')[0] ?? ''
  const own = Object.entries(OWN).find(([id]) => id === source)?.[1]
  return t(own ?? 'food.source.typical')
}
