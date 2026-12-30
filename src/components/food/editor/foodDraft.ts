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
import { filled } from '@/domain/text'
import { kcalToKj, SODIUM_TO_SALT } from '@/domain/units'
import { foodIcon } from '@/rules/foods/foodIcon'

export const LABEL: FieldCode[] = [
  'energy',
  'fat',
  'saturated_fat',
  'carbohydrate',
  'sugars',
  'fibre',
  'protein',
  'salt',
]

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

const PRINTED_DIGITS = 4

const ABOVE: readonly string[] = ['water', ...LABEL]

const MG_PER_G = 1000

const MOST = { servings: 10, ingredientLetters: 4000 }

export type FieldCode = Exclude<NutrientCode, 'sodium'> | 'salt'

interface Field {
  code: FieldCode
  stored: NutrientCode
  printed: number
  per: number
}

interface Unseen extends Pick<OwnFoodInput, 'category' | 'density' | 'ingredientsText' | 'servings'> {
  nutrientFlags: NutrientFlags
  nutrients: NutrientMap
}

export interface Draft {
  name: string
  brand: string
  barcode: string
  imageUrl: string | null
  icon: FoodIcon | null
  unit: 'g' | 'ml'
  isPerPortion: boolean
  values: Partial<Record<FieldCode, number | null>>
  portion: { id?: string | undefined; label: string; size: number | null }
  pack: number | null
  unseen?: Unseen
}

export const REST = NUTRIENT_CODES.flatMap((code) => (code === 'sodium' || ABOVE.includes(code) ? [] : [code]))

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
export function draftAsSold(food: Food, inKj: boolean): Draft {
  const none = { nutrients: {}, nutrientFlags: {}, servings: [], defaultServingId: null, density: null }
  return draftOf({ ...food, ...none, basisUnit: 'g' }, inKj)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function toFields(nutrients: NutrientMap, inKj: boolean): Draft['values'] {
  const values: Draft['values'] = {}
  for (const { code, stored, printed, per } of fields(inKj)) {
    const value = nutrients[stored]
    if (value !== undefined) values[code] = Number(((value * printed) / per).toPrecision(PRINTED_DIGITS))
  }
  return values
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
function flagsLeft(flags: NutrientFlags, before: NutrientMap, now: NutrientMap): NutrientFlags | undefined {
  const left = Object.entries(flags).filter(([code]) => isNutrientCode(code) && before[code] === now[code])
  return left.length > 0 ? Object.fromEntries(left) : undefined
}
