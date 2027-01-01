import type { FoodMark } from '@/shared/enums/foodSources'
import { allergensFromTags } from '@/shared/calculations/foods/allergens'
import { LICENSES } from '@/backend/config/foods/licenses'
import { LETTERS } from '@/shared/config/foods/limits'
import { productCode } from '@/shared/utils/barcode'
import type { FoodScores } from '@/shared/schemas/foods/food'
import type { NormalizedFood } from '@/backend/schemas/foods/normalizedFood'
import { NUTRIENT_CODES } from '@/shared/enums/nutrients'
import { foodIcons } from '@/shared/calculations/foods/FoodIcons'
import { scaleNutrients } from '@/shared/calculations/nutrients/amounts'
import { energyLooksInconsistent, looksImpossible } from '@/backend/utils/nutrients/plausible'
import { countryTags } from './CountryTags'
import { isEmpty, nutriments, valuesFor } from './labelValues'
import type { OffProduct } from '@/backend/schemas/foods/openFoodFacts'
import { OFF_LABEL } from '@/backend/config/foods/openFoodFacts'
import type { NutrientValues } from '@/shared/schemas/nutrients/nutrientMap'
import { preparedPerMl, servingAmount, servingsOf, unitOfPack } from './serving'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function foodOf(product: OffProduct): NormalizedFood | null {
  const name = nameOf(product)
  if (!name || !product.code) return null
  const { prepared, unit, ...values } = readLabel(product)
  const category = categoryOf(product)
  const pack = prepared ? null : product.product_quantity || null
  return {
    ...values,
    source: 'off',
    sourceId: product.code,
    name: name.slice(0, LETTERS.foodName),
    names: namesOf(product),
    brand: product.brands.split(',')[0]?.trim().slice(0, LETTERS.brand) || null,
    category,
    icon: foodIcons.of(name, category),
    ...codesOf(product),
    countries: countryTags.codesOf(product.countries_tags),
    density: null,
    defaultServingId: values.servings[0]?.id ?? null,
    packageQuantity: pack,
    packageUnit: pack ? unit : null,
    ingredientsText: product.ingredients_text.slice(0, OFF_LABEL.ingredientLetters) || null,
    ...pictureOf(product),
    license: LICENSES.off.id,
    attribution: LICENSES.off.attribution,
    sourceUrl: `https://world.openfoodfacts.org/product/${encodeURIComponent(product.code)}`,
    language: product.lang || null,
    scores: scoresOf(product),
    sourceUpdatedAt: product.last_modified_t ? new Date(product.last_modified_t * 1000) : null,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function categoryOf({ categories_tags: tags }: OffProduct): string | null {
  return (
    tags
      .at(-1)
      ?.replace(/^[a-z]{2}:/, '')
      .replaceAll('-', ' ') ?? null
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function codesOf({ code }: OffProduct): Pick<NormalizedFood, 'barcode' | 'barcodeAliases'> {
  const { main = null, keys = [] } = productCode(code) ?? {}
  return { barcode: main, barcodeAliases: keys }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function pictureOf({ image_front_url: url }: OffProduct): Pick<NormalizedFood, 'imageUrl' | 'imageLicense'> {
  return { imageUrl: url.startsWith('https://') ? url : null, imageLicense: url ? LICENSES.off.imageLicense : null }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Label extends Pick<
  NormalizedFood,
  'basisUnit' | 'nutrients' | 'nutrientFlags' | 'servings' | 'qualityFlags'
> {
  unit: 'g' | 'ml'
  prepared: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function readLabel(product: OffProduct): Label {
  const { per100, perServing, prepared } = statedValues(product)
  const unit = prepared && preparedPerMl(product) ? 'ml' : unitOfPack(product)
  const amount = servingAmount(product, { unit, prepared, kcal: per100.nutrients.energy })
  const { nutrients, flags, quality } = joined(per100, perServing, amount)
  const onlyPerServing = quality === 'per_serving_only' && !amount
  const basisUnit = onlyPerServing ? 'serving' : unit
  const impossible = !onlyPerServing && looksImpossible(nutrients, unit)
  const marks: (FoodMark | null)[] = [
    prepared ? 'prepared' : null,
    quality,
    energyLooksInconsistent(nutrients) ? 'energy_inconsistent' : null,
    impossible ? 'implausible' : null,
  ]
  return {
    unit,
    prepared,
    basisUnit,
    nutrients,
    nutrientFlags: flags,
    servings: servingsOf(product, amount, unit, onlyPerServing),
    qualityFlags: marks.filter((mark) => mark !== null),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function statedValues(product: OffProduct): { per100: NutrientValues; perServing: NutrientValues; prepared: boolean } {
  const sold = nutriments(product, 'as_sold')
  const asSold = { per100: valuesFor(sold, '100g'), perServing: valuesFor(sold, 'serving'), prepared: false }
  if (!isEmpty(asSold.per100) || !isEmpty(asSold.perServing)) return asSold
  const made = nutriments(product, 'prepared')
  const drink = { per100: valuesFor(made, 'prepared_100g'), perServing: valuesFor(made, 'prepared_serving') }
  return isEmpty(drink.per100) && isEmpty(drink.perServing) ? asSold : { ...drink, prepared: true }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function joined(
  per100: NutrientValues,
  perServing: NutrientValues,
  amount: number | null,
): NutrientValues & { quality: FoodMark | null } {
  if (isEmpty(perServing)) return { ...per100, quality: isEmpty(per100) ? 'no_nutrition_data' : null }
  if (isEmpty(per100) && !amount) return { ...perServing, quality: 'per_serving_only' }
  if (!amount) return { ...per100, quality: null }
  const scaled = scaleNutrients(perServing.nutrients, 100 / amount)
  if (isEmpty(per100)) return { ...perServing, nutrients: scaled, quality: 'per_serving_only' }

  const { nutrients, flags } = structuredClone(per100)
  let quality: FoodMark | null = null
  for (const code of NUTRIENT_CODES) {
    const stated = scaled[code]
    if (stated === undefined || nutrients[code] !== undefined) continue
    nutrients[code] = stated
    if (perServing.flags[code]) flags[code] = perServing.flags[code]
    quality = 'filled_from_serving'
  }
  return { nutrients, flags, quality }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function nameOf(product: OffProduct): string {
  const spoken = ['', 'en', 'fr'].includes(product.lang) ? '' : product.product_name_en || product.product_name_fr
  const names = [
    spoken,
    product.product_name,
    product.product_name_en,
    product.product_name_fr,
    product.product_name_ar,
    product.product_name_de,
    product.product_name_es,
    product.product_name_it,
    product.product_name_nl,
    product.product_name_pt,
    product.generic_name,
  ]
  return names.find(Boolean)?.trim() ?? ''
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function namesOf({ product_name_en: en, product_name_fr: fr }: OffProduct): Record<string, string> {
  const names: Record<string, string> = {}
  for (const [language, told] of Object.entries({ en, fr })) {
    const name = told.trim().slice(0, LETTERS.foodName)
    if (name) names[language] = name
  }
  return names
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function scoresOf(product: OffProduct): FoodScores {
  const nutriscore = product.nutriscore_grade.toLowerCase()
  const nova = ([1, 2, 3, 4] as const).find((group) => group === product.nova_group)
  const allergens = allergensFromTags(product.allergens_tags)
  const traces = allergensFromTags(product.traces_tags).filter((name) => !allergens.includes(name))
  return {
    ...(/^[a-e]$/.test(nutriscore) ? { nutriscore } : {}),
    ...(nova && { nova }),
    ...(allergens.length ? { allergens } : {}),
    ...(traces.length ? { traces } : {}),
  }
}
