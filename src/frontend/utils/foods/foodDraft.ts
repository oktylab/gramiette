import type { Food, OwnFoodInput } from '@/shared/schemas/foods/foods'
import type { FoodIcon } from '@/shared/enums/foodIcons'
import { NUTRIENT_CODES, type NutrientCode } from '@/shared/enums/nutrients'
import type { NutrientFlags, NutrientMap } from '@/shared/schemas/nutrients/nutrientMap'
import { isNutrientCode, unitOfNutrient } from '@/shared/calculations/nutrients/nutrientMap'
import { photoIdIn } from '@/shared/utils/photoAddress'
import { filled } from '@/shared/utils/text'
import { kcalToKj } from '@/shared/utils/units'
import { SALT_PER_SODIUM } from '@/shared/config/nutrients/nutrients'
import { LETTERS, MOST_OWN_SERVINGS } from '@/shared/config/foods/limits'
import { NUTRIENT_LABEL_CODES } from '@/frontend/config/nutrients/nutrient'
import { foodIcons } from '@/shared/calculations/foods/FoodIcons'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type FoodFieldCode = Exclude<NutrientCode, 'sodium'> | 'salt'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodField {
  code: FoodFieldCode
  stored: NutrientCode
  printed: number
  per: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodUnseen extends Pick<OwnFoodInput, 'category' | 'density' | 'ingredientsText' | 'servings'> {
  nutrientFlags: NutrientFlags
  nutrients: NutrientMap
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface FoodDraft {
  name: string
  brand: string
  barcode: string
  imageUrl: string | null
  icon: FoodIcon | null
  unit: 'g' | 'ml'
  isPerPortion: boolean
  values: Partial<Record<FoodFieldCode, number | null>>
  portion: { id?: string; label: string; size: number | null }
  pack: number | null
  unseen?: FoodUnseen
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function emptyDraft(): FoodDraft {
  return {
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
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function restCodes(): Exclude<NutrientCode, 'sodium'>[] {
  const above: readonly string[] = ['water', ...NUTRIENT_LABEL_CODES]
  return NUTRIENT_CODES.flatMap((code) => (code === 'sodium' || above.includes(code) ? [] : [code]))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function fieldUnit(code: FoodFieldCode, inKj: boolean): string {
  if (code === 'salt') return 'g'
  return code === 'energy' && inKj ? 'kJ' : unitOfNutrient(code)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function foodDraftOf(food: Food, inKj: boolean): FoodDraft {
  const unit = food.basisUnit === 'ml' ? 'ml' : 'g'
  const measured = food.servings.filter((serving) => serving.unit === unit)
  const portion = measured.find(({ id }) => id === food.defaultServingId) ?? measured[0]
  const values = toFields(food.nutrients, inKj)
  return {
    name: food.name,
    brand: food.brand ?? '',
    barcode: food.barcode ?? '',
    imageUrl: photoIdIn(food.imageUrl) ? food.imageUrl : null,
    icon: food.icon === foodIcons.of(food.name, food.category) ? null : food.icon,
    unit,
    isPerPortion: false,
    values,
    portion: portion ? { id: portion.id, label: portion.label, size: portion.quantity } : { label: '', size: null },
    pack: food.packageQuantity,
    unseen: {
      category: food.category,
      density: food.density,
      ingredientsText: food.ingredientsText?.slice(0, LETTERS.ingredients),
      servings: food.servings.flatMap(({ unit: measure, ...serving }) =>
        serving.id === portion?.id || measure === 'serving' ? [] : { ...serving, unit: measure },
      ),
      nutrientFlags: food.nutrientFlags,
      nutrients: fromFields({ ...emptyDraft(), values }, inKj),
    },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function draftAsSold(food: Food, inKj: boolean): FoodDraft {
  const none = { nutrients: {}, nutrientFlags: {}, servings: [], defaultServingId: null, density: null }
  return foodDraftOf({ ...food, ...none, basisUnit: 'g' }, inKj)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function toFields(nutrients: NutrientMap, inKj: boolean): FoodDraft['values'] {
  const values: FoodDraft['values'] = {}
  for (const { code, stored, printed, per } of fields(inKj)) {
    const value = nutrients[stored]
    if (value !== undefined) values[code] = Number(((value * printed) / per).toPrecision(4))
  }
  return values
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function fromFields({ values, isPerPortion, portion }: FoodDraft, inKj: boolean): NutrientMap {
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
export function missingField({ name, values, isPerPortion, portion }: FoodDraft): 'name' | 'energy' | 'portion' | null {
  if (!name.trim()) return 'name'
  if (isPerPortion && !portion.size) return 'portion'
  return typeof values.energy === 'number' ? null : 'energy'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function toInput(draft: FoodDraft, inKj: boolean, portionLabel: string): OwnFoodInput {
  const { name, brand, barcode, imageUrl, icon, unit, portion, pack, unseen } = draft
  const { servings: others = [], nutrientFlags = {}, nutrients: before = {}, ...rest } = unseen ?? {}
  const nutrients = fromFields(draft, inKj)
  const first = { id: portion.id, label: filled(portion.label) ?? portionLabel, unit }
  const servings = portion.size ? [{ ...first, quantity: portion.size }, ...others] : others
  return {
    ...rest,
    ...{ name: name.trim(), brand: filled(brand), barcode: filled(barcode), imageUrl, icon },
    ...{ basisUnit: unit, nutrients, nutrientFlags: flagsLeft(nutrientFlags, before, nutrients) },
    ...{ servings: servings.slice(0, MOST_OWN_SERVINGS), packageQuantity: pack || null },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fields(inKj: boolean): FoodField[] {
  return NUTRIENT_CODES.map((stored) => {
    if (stored === 'sodium') return { code: 'salt', stored, printed: SALT_PER_SODIUM, per: 1000 }
    return { code: stored, stored, printed: stored === 'energy' && inKj ? kcalToKj(1) : 1, per: 1 }
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function flagsLeft(flags: NutrientFlags, before: NutrientMap, now: NutrientMap): NutrientFlags | undefined {
  const left = Object.entries(flags).filter(([code]) => isNutrientCode(code) && before[code] === now[code])
  return left.length > 0 ? Object.fromEntries(left) : undefined
}
