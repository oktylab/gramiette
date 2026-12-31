import { foodIcons } from '@/shared/calculations/foods/FoodIcons'
import { computeRecipe, type RecipeSums } from '@/shared/calculations/foods/recipeSums'
import { tryNutrients } from '@/shared/calculations/nutrients/amounts'
import { LETTERS } from '@/shared/config/foods/limits'
import type { FoodIcon } from '@/shared/enums/foodIcons'
import type { T } from '@/shared/i18n/language/translator'
import type { FoodSnapshot, NutritionBasis, Portion } from '@/shared/schemas/foods/food'
import type { RecipeFood } from '@/shared/schemas/foods/foods'
import type { RecipeInput } from '@/shared/schemas/foods/recipes'
import { filled } from '@/shared/utils/text'
import { defaultAmount } from '@/frontend/utils/foods/foodPortions'
import { isForPrepared, type FoodSheetFood } from '@/frontend/utils/foods/foodSheetFood'
import { tidyName } from '@/frontend/utils/format/formatFoodName'
import { formatUnitOptions } from '@/frontend/utils/format/formatUnitOptions'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface RecipeChosen {
  key: string
  imperial: boolean
  instead?: LibraryDraftLine | undefined
  portion?: Portion | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface DraftFood {
  id: string | null
  icon: FoodIcon
  imageUrl: string | null
  basis: NutritionBasis
  kept?: FoodSnapshot
  prepared?: 'asks' | 'taken'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface LibraryDraftLine {
  key: string
  food: DraftFood
  name: string
  amount: number | null
  unit: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface LibraryRecipeDraft {
  name: string
  icon: FoodIcon | null
  servings: number | null
  cookedWeightG: number | null
  split: boolean
  notes: string
  lines: LibraryDraftLine[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface DecidedLine {
  food: DraftFood
  amount: number
  unit: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function newRecipeDraft(): LibraryRecipeDraft {
  return { name: '', icon: null, servings: 2, cookedWeightG: null, split: false, notes: '', lines: [] }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function recipeDraftOf({ name, icon, recipe }: RecipeFood): LibraryRecipeDraft {
  const { servings, cookedWeightG, split, notes, ingredients } = recipe
  return {
    ...{ name, icon: icon === foodIcons.of(name) ? null : icon, servings, cookedWeightG, split, notes: notes ?? '' },
    lines: ingredients.map(({ foodId, amount, unit, snapshot }, index) => ({
      key: String(index),
      food: {
        id: foodId,
        icon: snapshot.icon ?? foodIcons.of(snapshot.name),
        imageUrl: snapshot.imageUrl ?? null,
        basis: snapshot,
        kept: snapshot,
      },
      name: snapshot.name,
      amount,
      unit,
    })),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function draftOfCopy(recipe: RecipeFood, t: T): LibraryRecipeDraft {
  const room = LETTERS.recipeName - t('library.copyName', { name: '' }).length
  const name = recipe.name.slice(0, room).replace(/[\uD800-\uDBFF]$/, '')
  return { ...recipeDraftOf(recipe), name: t('library.copyName', { name }) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function lineOfFood(
  food: FoodSheetFood,
  { key, imperial, instead, portion }: RecipeChosen,
  t: T,
): LibraryDraftLine {
  const { basis, name, icon, imageUrl = null, foodId } = food
  const isKept = !!instead?.amount && formatUnitOptions(basis, t, imperial).some(({ value }) => value === instead.unit)
  const { amount, unit } = isKept ? instead : (portion ?? defaultAmount(basis, imperial))
  const chosen: DraftFood = { id: foodId, icon, imageUrl, basis }
  if (isForPrepared(food)) chosen.prepared = 'asks'
  return { key, food: chosen, name, amount, unit }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isOpen({ food, amount }: LibraryDraftLine): boolean {
  return !amount || food.prepared === 'asks'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function sumsOf(draft: LibraryRecipeDraft): RecipeSums | null {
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
export function missingOf(draft: LibraryRecipeDraft): 'name' | 'servings' | 'lines' | null {
  if (!draft.name.trim()) return 'name'
  if (!draft.servings) return 'servings'
  return decidedLines(draft).length ? null : 'lines'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function draftInput(draft: LibraryRecipeDraft): RecipeInput | null {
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
      foodId: food.id,
      kept: food.kept,
      amount,
      unit,
    })),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function suggestedName(lines: LibraryDraftLine[], t: T): string {
  const energyOf = ({ food, amount, unit }: LibraryDraftLine): number =>
    tryNutrients(food.basis, { amount, unit })?.nutrients.energy ?? 0
  const most = lines.toSorted((a, b) => energyOf(b) - energyOf(a)).slice(0, 2)
  const [first, second] = most.map(({ name }) => tidyName(name).split(',')[0]?.trim() ?? '')
  if (!first || !second || first === second) return first ?? ''
  const name = t('library.nameOfTwo', { a: first, b: second.charAt(0).toLowerCase() + second.slice(1) })
  return name.slice(0, LETTERS.recipeName)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function decidedLines({ lines }: LibraryRecipeDraft): DecidedLine[] {
  return lines.flatMap((line) => {
    const { food, amount, unit } = line
    return amount && !isOpen(line) ? [{ food, amount, unit }] : []
  })
}
