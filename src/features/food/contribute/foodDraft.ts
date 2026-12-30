import type { Food, OwnFoodInput } from '@/contracts/foods'
import type { FoodIcon } from '@/domain/foodIcons'
import {
  isNutrientCode,
  NUTRIENT_CODES,
  type NutrientCode,
  type NutrientFlags,
  type NutrientMap,
  unitOf,
} from '@/domain/nutrients'
import { photoIdIn } from '@/domain/photos'
import { filled } from '@/domain/typedText'
import { kcalToKj, SODIUM_TO_SALT } from '@/domain/units'
import { foodIcon } from '@/rules/foods/foodIcon'

// Labels in Europe state salt; stored is sodium.
export type FieldCode = Exclude<NutrientCode, 'sodium'> | 'salt'

interface Field {
  code: FieldCode
  stored: NutrientCode
  /** so many of what the packet prints are `per` of what is stored */
  printed: number
  per: number
}

// What the form does not show of the food it started from, so that saving does not lose it.
interface Unseen extends Pick<OwnFoodInput, 'category' | 'density' | 'ingredientsText' | 'servings'> {
  nutrientFlags: NutrientFlags
  /** as they were, to know which ones were typed over */
  nutrients: NutrientMap
}

// A food being written down from its packet, as printed.
export interface Draft {
  name: string
  brand: string
  barcode: string
  /** a photo of one's own; that of a product stays with the product */
  imageUrl: string | null
  /** null as long as the name says which */
  icon: FoodIcon | null
  unit: 'g' | 'ml'
  /** the values are for one portion instead of 100 g */
  isPerPortion: boolean
  values: Partial<Record<FieldCode, number | null>>
  portion: { id?: string | undefined; label: string; size: number | null }
  pack: number | null
  unseen?: Unseen
}

export const EMPTY_DRAFT: Draft = {
  name: '',
  brand: '',
  barcode: '',
  imageUrl: null,
  icon: null,
  unit: 'g',
  isPerPortion: false,
  values: {},
  portion: { label: '', size: null },
  pack: null,
}

const MG_PER_G = 1000
const MOST = { servings: 10, ingredientLetters: 4000 }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function fieldUnit(code: FieldCode, inKj: boolean): string {
  if (code === 'salt') return 'g'
  return code === 'energy' && inKj ? 'kJ' : unitOf(code)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function draftOf(food: Food, inKj: boolean): Draft {
  const unit = food.basisUnit === 'ml' ? 'ml' : 'g'
  // A cup of 240 ml is not 240 g: only a portion in the unit of the values is shown.
  const measured = food.servings.filter((serving) => serving.unit === unit)
  const portion = measured.find(({ id }) => id === food.defaultServingId) ?? measured[0]
  const values = toFields(food.nutrients, inKj)
  return {
    name: food.name,
    brand: food.brand ?? '',
    barcode: food.barcode ?? '',
    imageUrl: photoIdIn(food.imageUrl) ? food.imageUrl : null,
    icon: food.icon === foodIcon(food.name, food.category) ? null : food.icon,
    unit,
    isPerPortion: false,
    values,
    portion: { id: portion?.id, label: portion?.label ?? '', size: portion?.quantity ?? null },
    pack: food.packageQuantity,
    unseen: {
      category: food.category,
      density: food.density,
      ingredientsText: food.ingredientsText?.slice(0, MOST.ingredientLetters),
      servings: food.servings.flatMap(({ unit: measure, ...serving }) =>
        serving.id === portion?.id || measure === 'serving' ? [] : { ...serving, unit: measure },
      ),
      nutrientFlags: food.nutrientFlags,
      nutrients: fromFields({ ...EMPTY_DRAFT, values }, inKj),
    },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The powder of a label that states only the drink: without the values and portions of the drink.
export function draftAsSold(food: Food, inKj: boolean): Draft {
  const none = { nutrients: {}, nutrientFlags: {}, servings: [], defaultServingId: null, density: null }
  return draftOf({ ...food, ...none, basisUnit: 'g' }, inKj)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Stored values as a label would print them, to four digits.
export function toFields(nutrients: NutrientMap, inKj: boolean): Draft['values'] {
  const values: Draft['values'] = {}
  for (const { code, stored, printed, per } of fields(inKj)) {
    const value = nutrients[stored]
    if (value !== undefined) values[code] = Number(((value * printed) / per).toPrecision(4))
  }
  return values
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// As they are stored: per 100, kcal, sodium in mg. What was left empty stays unknown.
export function fromFields({ values, isPerPortion, portion }: Draft, inKj: boolean): NutrientMap {
  const portions = isPerPortion && portion.size ? 100 / portion.size : 1
  const nutrients: NutrientMap = {}
  for (const { code, stored, printed, per } of fields(inKj)) {
    const typed = values[code]
    if (typeof typed === 'number') nutrients[stored] = ((typed * portions) / printed) * per
  }
  return nutrients
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fields(inKj: boolean): Field[] {
  return NUTRIENT_CODES.map((stored) => {
    if (stored === 'sodium') return { code: 'salt', stored, printed: SODIUM_TO_SALT, per: MG_PER_G }
    return { code: stored, stored, printed: stored === 'energy' && inKj ? kcalToKj(1) : 1, per: 1 }
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The first field a food cannot do without that is still empty, by its name in the form.
export function missingField({ name, values, isPerPortion, portion }: Draft): 'name' | 'energy' | 'portion' | null {
  if (!name.trim()) return 'name'
  if (isPerPortion && !portion.size) return 'portion'
  return typeof values.energy === 'number' ? null : 'energy'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function toInput(draft: Draft, inKj: boolean, portionLabel: string): OwnFoodInput {
  const { name, brand, barcode, imageUrl, icon, unit, portion, pack, unseen } = draft
  const { servings: others = [], nutrientFlags = {}, nutrients: before = {}, ...rest } = unseen ?? {}
  const nutrients = fromFields(draft, inKj)
  const first = { id: portion.id, label: filled(portion.label) ?? portionLabel, unit }
  const servings = portion.size ? [{ ...first, quantity: portion.size }, ...others] : others
  return {
    ...rest,
    ...{ name: name.trim(), brand: filled(brand), barcode: filled(barcode), imageUrl, icon },
    ...{ basisUnit: unit, nutrients, nutrientFlags: flagsLeft(nutrientFlags, before, nutrients) },
    ...{ servings: servings.slice(0, MOST.servings), packageQuantity: pack || null },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A value typed over is the person's own, and no estimate any more.
function flagsLeft(flags: NutrientFlags, before: NutrientMap, now: NutrientMap): NutrientFlags | undefined {
  const left = Object.entries(flags).filter(([code]) => isNutrientCode(code) && before[code] === now[code])
  return left.length > 0 ? Object.fromEntries(left) : undefined
}
