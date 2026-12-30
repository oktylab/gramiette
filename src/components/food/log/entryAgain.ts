import type { z } from 'zod'
import type { Entry, EntryInput } from '@/contracts/diaryEntries'

// The same food, amount, meal and day, for Undo, with the numbers it had: its food may have been corrected since.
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
