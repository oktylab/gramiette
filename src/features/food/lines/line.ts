import type { EntrySource, SavedMeal, SheetFood } from '@/components/food'
import type { NutrientFlags, NutrientMap } from '@/domain/nutrients'
import { type Amount, nutritionOf } from '@/features/food/amount'
import { type NutrientTotals, sumNutrients } from '@/rules/nutrients/sumNutrients'

// One of several foods on their way into the diary: picked on Add, scanned one after another, or of a saved meal.
export interface Line {
  key: string
  name: string
  /** the food the numbers come from; null for a whole saved meal */
  food: SheetFood | null
  meal?: SavedMeal
  amount: Amount
  /** an estimate: shown as "~" and kept with the entry */
  isGuess: boolean
  foundBy: EntrySource
  /** a food whose label states only the finished drink or dish: whether the person said that they weigh that */
  prepared?: 'asks' | 'taken' | undefined
}

interface LineNumbers {
  nutrients: NutrientMap
  flags: NutrientFlags
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Scanned or picked again, a food keeps the amount it was given; the camera may see the same code twice.
export function withLine(lines: Line[], line: Line): Line[] {
  return lines.some(({ key }) => key === line.key) ? lines : [...lines, line]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// undefined: no food, no amount, a unit the food does not have, or values that may be those of the drink.
export function lineNumbers({ meal, food, amount, prepared }: Line): LineNumbers | undefined {
  if (prepared === 'asks') return undefined
  if (meal) return { nutrients: meal.totals.totals, flags: meal.totals.flags }
  return (food && nutritionOf(food.basis, amount)) ?? undefined
}

export const nameOf = ({ food, name }: Line, locale: string): string => food?.names?.[locale] ?? food?.name ?? name

export const isReady = (line: Line): boolean => lineNumbers(line) !== undefined

export const linesSum = (lines: Line[]): NutrientTotals =>
  sumNutrients(lines.flatMap((line) => lineNumbers(line) ?? []))
