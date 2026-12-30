import { isForPrepared, type SheetFood } from '@/components/food/item/sheetFood'
import { LETTERS } from '@/config/limits'
import type { Recipe, RecipeInput } from '@/contracts/recipes'
import type { FoodSnapshot, NutritionBasis, Portion } from '@/domain/food'
import type { FoodIcon } from '@/domain/foodIcons'
import { filled } from '@/domain/text'
import { tryNutrients } from '@/rules/nutrients/amounts'
import type { T } from '@/i18n'
import { tidyName } from '@/page/format/foodName'
import { unitOptions } from '@/page/format/unitOptions'
import { foodIcon } from '@/rules/foods/foodIcon'
import { defaultAmount } from '@/rules/foods/portions'
import { computeRecipe, type RecipeSums } from '@/rules/meals/recipeSums'

export const EMPTY_DRAFT: Draft = {
  ...{ name: '', icon: null, servings: 2, cookedWeightG: null },
  ...{ split: false, notes: '', lines: [] },
}

const NAMED = 2

interface StoredFood {
  foodId: string | null
  recipeId: string | null
  brand: string | null
  icon: FoodIcon
  imageUrl: string | null
  basis: NutritionBasis
  kept?: FoodSnapshot
}

interface Chosen {
  imperial: boolean
  instead?: DraftLine | undefined
  portion?: Portion | null
}

interface DraftFood {
  id: string | null
  isRecipe: boolean
  brand: string | null
  icon: FoodIcon
  imageUrl: string | null
  basis: NutritionBasis
  kept?: FoodSnapshot | undefined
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
  icon: FoodIcon | null
  servings: number | null
  cookedWeightG: number | null
  split: boolean
  notes: string
  lines: DraftLine[]
}

interface DecidedLine {
  food: DraftFood
  amount: number
  unit: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function draftFood({ foodId, recipeId, brand, kept, ...shown }: StoredFood): DraftFood {
  if (recipeId) return { ...shown, id: recipeId, isRecipe: true, brand: null }
  return { ...shown, id: foodId, isRecipe: false, brand, kept }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function draftOf({ name, icon, servings, cookedWeightG, split, notes, ingredients }: Recipe): Draft {
  return {
    name,
    icon,
    servings,
    cookedWeightG,
    split,
    notes: notes ?? '',
    lines: ingredients.map(({ foodId, recipeId, amount, unit, snapshot }) => ({
      key: crypto.randomUUID(),
      food: draftFood({
        ...{ foodId, recipeId, brand: snapshot.brand ?? null, basis: snapshot, kept: snapshot },
        ...{ icon: snapshot.icon ?? foodIcon(snapshot.name), imageUrl: snapshot.imageUrl ?? null },
      }),
      name: snapshot.name,
      amount,
      unit,
    })),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function draftOfCopy(recipe: Recipe, t: T): Draft {
  const draft = draftOf(recipe)
  const room = LETTERS.recipeName - t('library.copyName', { name: '' }).length
  const name = recipe.name.slice(0, room).replace(/[\uD800-\uDBFF]$/, '')
  return { ...draft, name: t('library.copyName', { name }) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function lineOfFood(food: SheetFood, { imperial, instead, portion }: Chosen, t: T): DraftLine {
  const { basis, brand, name, icon, imageUrl = null } = food
  const isKept = !!instead?.amount && unitOptions(basis, t, imperial).some(({ value }) => value === instead.unit)
  const { amount, unit } = isKept ? instead : (portion ?? defaultAmount(basis, imperial))
  const chosen = draftFood({ foodId: food.foodId, recipeId: food.recipeId ?? null, brand, icon, imageUrl, basis })
  return {
    key: instead?.key ?? crypto.randomUUID(),
    food: isForPrepared(food) ? { ...chosen, prepared: 'asks' } : chosen,
    name,
    amount,
    unit,
  }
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
export function isOpen({ food, amount }: DraftLine): boolean {
  return !amount || food.prepared === 'asks'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
export function missingOf(draft: Draft): 'name' | 'servings' | 'lines' | null {
  if (!draft.name.trim()) return 'name'
  if (!draft.servings) return 'servings'
  return decidedLines(draft).length ? null : 'lines'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function suggestedName(lines: DraftLine[], t: T): string {
  const energyOf = ({ food, amount, unit }: DraftLine): number =>
    tryNutrients(food.basis, { amount, unit })?.nutrients.energy ?? 0
  const most = lines.toSorted((a, b) => energyOf(b) - energyOf(a)).slice(0, NAMED)
  const [first, second] = most.map(({ name }) => tidyName(name).split(',')[0]?.trim() ?? '')
  if (!first || !second || first === second) return first ?? ''
  return t('library.nameOfTwo', { a: first, b: second.charAt(0).toLowerCase() + second.slice(1) }).slice(
    0,
    LETTERS.recipeName,
  )
}
