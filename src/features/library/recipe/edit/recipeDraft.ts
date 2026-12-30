import type { RecipeInput } from '@/contracts/recipes'
import type { FoodSnapshot } from '@/domain/food'
import type { FoodIcon } from '@/domain/foodIcons'
import { filled } from '@/domain/typedText'
import { computeRecipe, type RecipeSums } from '@/rules/meals/computeRecipe'
import type { NutritionBasis } from '@/rules/nutrients/toBasis'

export interface DraftFood {
  /** null for what is in no list, or was deleted since: its copy counts */
  id: string | null
  /** another recipe as the ingredient */
  isRecipe: boolean
  brand: string | null
  icon: FoodIcon
  /** of the product, in the place of the drawing */
  imageUrl: string | null
  basis: NutritionBasis
  /** the copy the ingredient has already; none for a food that was just chosen */
  kept?: FoodSnapshot | undefined
  /** its label states only the finished drink or dish: whether the person said that they weigh that */
  prepared?: 'asks' | 'taken' | undefined
}

export interface DraftLine {
  key: string
  food: DraftFood
  name: string
  amount: number | null
  unit: string
}

export interface Draft {
  name: string
  /** null as long as the name says which */
  icon: FoodIcon | null
  servings: number | null
  cookedWeightG: number | null
  /** goes into the diary food by food */
  split: boolean
  notes: string
  lines: DraftLine[]
}

export const EMPTY_DRAFT: Draft = {
  ...{ name: '', icon: null, servings: 2, cookedWeightG: null },
  ...{ split: false, notes: '', lines: [] },
}

interface DecidedLine {
  food: DraftFood
  amount: number
  unit: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function decidedLines({ lines }: Draft): DecidedLine[] {
  return lines.flatMap((line) => {
    const { food, amount, unit } = line
    return amount && !isOpen(line) ? [{ food, amount, unit }] : []
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Its amount or what is weighed of it still has to be said.
export function isOpen({ food, amount }: DraftLine): boolean {
  return !amount || food.prepared === 'asks'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Null without portions or foods, and when a food cannot be measured in the unit of its line.
export function sumsOf(draft: Draft): RecipeSums | null {
  const lines = decidedLines(draft)
  const { servings, cookedWeightG } = draft
  if (!lines.length || !servings) return null
  try {
    return computeRecipe(
      lines.map(({ food, amount, unit }) => ({ food: food.basis, amount, unit })),
      { servings, cookedWeightG },
    )
  } catch {
    return null
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What it still needs to be saved, in the order of the page.
export function missingOf(draft: Draft): 'name' | 'servings' | 'lines' | null {
  if (!draft.name.trim()) return 'name'
  if (!draft.servings) return 'servings'
  return decidedLines(draft).length ? null : 'lines'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Null while something is missing.
export function draftInput(draft: Draft): RecipeInput | null {
  const { servings } = draft
  const name = draft.name.trim()
  const lines = decidedLines(draft)
  if (missingOf(draft) || !servings) return null
  return {
    name,
    icon: draft.icon,
    servings,
    cookedWeightG: draft.cookedWeightG || null,
    split: draft.split,
    notes: filled(draft.notes),
    ingredients: lines.map(({ food, amount, unit }) => ({
      ...(food.isRecipe ? { recipeId: food.id } : { foodId: food.id, kept: food.kept }),
      amount,
      unit,
    })),
  }
}
