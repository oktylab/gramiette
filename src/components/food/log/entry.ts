import { DRINKS_SLOT } from '@/domain/entries'
import type { z } from 'zod'
import type { SheetFood } from '@/components/food/item/sheetFood'
import { type DrinkKind, isPlain } from '@/config/drinks'
import type { diaryEntries, Entry, EntryInput } from '@/contracts/diaryEntries'
import type { Sent } from '@/core/endpoint'
import type { T } from '@/i18n'

export interface Where {
  date: string
  meal: string
}

export type NewEntry = Sent<typeof diaryEntries.add>['body']

export type EntrySource = NonNullable<NewEntry['sourceKind']>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function drinkEntry(kind: DrinkKind, ml: number, date: string, t: T): NewEntry & { snapshot: object } {
  return {
    date,
    mealSlot: DRINKS_SLOT,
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function entryAgain(entry: Entry): z.input<typeof EntryInput> {
  const { date, mealSlot, amount, unit, estimated, note, foodId, recipeId, snapshot: kept } = entry
  const place = { date, mealSlot, amount, unit, estimated, note, sourceKind: 'copy' as const, kept }
  if (recipeId) return { ...place, recipeId }
  if (foodId) return { ...place, foodId }
  const { source, basisUnit, nutrients, servings, defaultServingId, license, attribution, imageUrl, icon } = kept
  const { name, brand } = entry
  return {
    ...place,
    snapshot: {
      ...{ name, brand, source, basisUnit, nutrients, servings, defaultServingId, license, attribution },
      ...{ imageUrl, icon },
    },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function foodRef(food: SheetFood): Pick<NewEntry, 'foodId' | 'recipeId' | 'snapshot'> {
  const { recipeId, foodId, name, brand, source, license, attribution, imageUrl } = food
  if (recipeId) return { recipeId }
  if (foodId) return { foodId }
  const { basisUnit, nutrients, servings, defaultServingId } = food.basis
  return {
    snapshot: { name, brand, source, basisUnit, nutrients, servings, defaultServingId, license, attribution, imageUrl },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function whereQuery({ date, meal }: Where): string {
  return `date=${date}&meal=${encodeURIComponent(meal)}`
}
