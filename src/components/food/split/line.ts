import type { RecipeDto } from '@/components/food/item/item'
import { type SheetFood, sheetFoodFromEntry } from '@/components/food/item/sheetFood'
import { type EntrySource, foodRef, type Where } from '@/components/food/log/entry'
import { entryCall, type LogCall, splitCall } from '@/components/food/log/logFood'
import type { NutrientFlags, NutrientMap } from '@/domain/nutrients'
import type { Fmt } from '@/page/format/makeFormat'
import { unpackedAmount } from '@/rules/meals/recipeSums'
import { type Amount, type NutrientTotals, sumNutrients, tryNutrients } from '@/rules/nutrients/amounts'

export interface Line {
  key: string
  name: string
  food: SheetFood | null
  split?: RecipeDto
  amount: Amount
  isGuess: boolean
  foundBy: EntrySource
  prepared?: 'asks' | 'taken' | undefined
}

interface LineNumbers {
  nutrients: NutrientMap
  flags: NutrientFlags
}

interface LinesEnergy {
  text: string
  isLeast: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function lineNumbers({ split, food, amount, prepared }: Line): LineNumbers | undefined {
  if (prepared === 'asks') return undefined
  if (split) return { nutrients: split.nutrition.perServing, flags: split.nutrition.flags }
  return (food && tryNutrients(food.basis, amount)) ?? undefined
}

export const nameOf = ({ food, name }: Line, locale: string): string => food?.names?.[locale] ?? food?.name ?? name

export const isReady = (line: Line): boolean => lineNumbers(line) !== undefined

export const linesSum = (lines: Line[]): NutrientTotals =>
  sumNutrients(lines.flatMap((line) => lineNumbers(line) ?? []))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function lineCalls(lines: Line[], at: Where): LogCall[] {
  return lines.flatMap(({ split, food, amount: { amount, unit }, isGuess, foundBy }) => {
    if (split) return [splitCall(split.id, at)]
    if (!food || !amount) return []
    const sourceKind = food.recipeId ? 'recipe' : foundBy
    const place = { date: at.date, mealSlot: at.meal }
    return [entryCall({ ...place, amount, unit, estimated: isGuess, sourceKind, ...foodRef(food) })]
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function linesFromRecipe({ ingredients, servings }: RecipeDto): Line[] {
  return ingredients.map(({ snapshot, amount, unit, ...ids }, index) => ({
    key: String(index),
    name: snapshot.name,
    food: sheetFoodFromEntry({ ...ids, snapshot, name: snapshot.name, brand: snapshot.brand }),
    amount: { amount: unpackedAmount(amount, 1 / servings), unit },
    isGuess: false,
    foundBy: 'recipe',
  }))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function linesEnergy(lines: Line[], fmt: Fmt): LinesEnergy {
  const { totals, flags, count } = linesSum(lines)
  if (count > 0 && totals.energy === undefined) return { text: `? ${fmt.energyUnit}`, isLeast: false }
  const about = lines.some(({ isGuess }) => isGuess) ? '~' : ''
  return { text: about + fmt.energy(totals.energy ?? 0), isLeast: flags.energy === 'partial' }
}
