import type { T } from '@/i18n'
import { type DrinkKind, isPlain } from '@/config/drinks'
import type { NewEntry } from './logEntries'

// Into the drinks of the day, where its volume counts for the water goal and the rest for the totals.
export function drinkEntry(kind: DrinkKind, ml: number, date: string, t: T): NewEntry & { snapshot: object } {
  return {
    date,
    mealSlot: 'drinks',
    amount: ml,
    unit: 'ml',
    sourceKind: 'drink',
    estimated: !isPlain(kind),
    snapshot: {
      name: t(`drinks.kind.${kind.id}`),
      source: 'drink',
      sourceId: kind.id,
      basisUnit: 'ml',
      nutrients: kind.per100,
      attribution: t('drinks.attribution'),
    },
  }
}
