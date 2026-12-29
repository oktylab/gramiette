import { LETTERS } from '@/config/letters'
import { LICENSES } from '@/config/licenses'
import { allergensFromTags } from '@/domain/allergens'
import { productCode } from '@/domain/barcode'
import { countriesByOffTag } from '@/domain/countries'
import type { FoodScores, NormalizedFood } from '@/domain/food'
import { NUTRIENT_CODES } from '@/domain/nutrients'
import { foodIcon } from '@/rules/foods/foodIcon'
import { energyLooksInconsistent } from '@/rules/nutrients/energyLooksInconsistent'
import { scaleNutrients } from '@/rules/nutrients/nutrientsFor'
import { looksImpossible } from '@/rules/nutrients/plausible'
import { isEmpty, nutriments, type Values, valuesFor } from './labelValues'
import type { OffProduct } from './product'
import { preparedPerMl, servingAmount, servingsOf, unitOfPack } from './serving'

const COUNTRIES = countriesByOffTag()
const LONGEST = { name: LETTERS.foodName, brand: LETTERS.brand, ingredients: 4000 } as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Null for a product without a name or a code.
export function foodOf(product: OffProduct): NormalizedFood | null {
  const name = nameOf(product)
  if (!name || !product.code) return null
  const { prepared, unit, ...values } = readLabel(product)
  const category = categoryOf(product)
  // the pack weighs what is sold, not what is made from it
  const pack = prepared ? null : product.product_quantity || null
  return {
    ...values,
    source: 'off',
    sourceId: product.code,
    name: name.slice(0, LONGEST.name),
    names: namesOf(product),
    brand: product.brands.split(',')[0]?.trim().slice(0, LONGEST.brand) || null,
    category,
    icon: foodIcon(name, category),
    ...codesOf(product),
    countries: product.countries_tags.flatMap((tag) => COUNTRIES.get(tag) ?? []),
    density: null,
    defaultServingId: values.servings[0]?.id ?? null,
    packageQuantity: pack,
    packageUnit: pack ? unit : null,
    ingredientsText: product.ingredients_text.slice(0, LONGEST.ingredients) || null,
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
// The last of its categories is the closest one.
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

interface Label extends Pick<
  NormalizedFood,
  'basisUnit' | 'nutrients' | 'nutrientFlags' | 'servings' | 'qualityFlags'
> {
  /** what the pack is measured in */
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
  // kJ typed as kcal, or the values of a pack typed as per 100 g
  const impossible = !onlyPerServing && looksImpossible(nutrients, unit)
  return {
    unit,
    prepared,
    basisUnit,
    nutrients,
    nutrientFlags: flags,
    servings: servingsOf(product, amount, unit, onlyPerServing),
    qualityFlags: [
      prepared ? 'prepared' : null,
      quality,
      energyLooksInconsistent(nutrients) ? 'energy_inconsistent' : null,
      impossible ? 'implausible' : null,
    ].filter((flag) => flag !== null),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A soup powder or a syrup may state its values only for the soup or the drink made from it.
function statedValues(product: OffProduct): { per100: Values; perServing: Values; prepared: boolean } {
  const sold = nutriments(product, 'as_sold')
  const asSold = { per100: valuesFor(sold, '100g'), perServing: valuesFor(sold, 'serving'), prepared: false }
  if (!isEmpty(asSold.per100) || !isEmpty(asSold.perServing)) return asSold
  const made = nutriments(product, 'prepared')
  const drink = { per100: valuesFor(made, 'prepared_100g'), perServing: valuesFor(made, 'prepared_serving') }
  return isEmpty(drink.per100) && isEmpty(drink.perServing) ? asSold : { ...drink, prepared: true }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Some labels have one or two values per 100 g and the rest per serving: the serving fills what the column lacks.
function joined(per100: Values, perServing: Values, amount: number | null): Values & { quality: string | null } {
  if (isEmpty(perServing)) return { ...per100, quality: isEmpty(per100) ? 'no_nutrition_data' : null }
  if (isEmpty(per100) && !amount) return { ...perServing, quality: 'per_serving_only' }
  if (!amount) return { ...per100, quality: null }
  const scaled = scaleNutrients(perServing.nutrients, 100 / amount)
  if (isEmpty(per100)) return { ...perServing, nutrients: scaled, quality: 'per_serving_only' }

  const { nutrients, flags } = structuredClone(per100)
  const lacking = NUTRIENT_CODES.filter((code) => scaled[code] !== undefined && nutrients[code] === undefined)
  for (const code of lacking) {
    nutrients[code] = scaled[code]
    if (perServing.flags[code]) flags[code] = perServing.flags[code]
  }
  return { nutrients, flags, quality: lacking.length ? 'filled_from_serving' : null }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A name in a language of the app before one in Romanian; the others stay in `names`.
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
function namesOf({ product_name_en: en, product_name_fr: fr }: OffProduct): NormalizedFood['names'] {
  const names: Record<string, string> = {}
  for (const [language, told] of Object.entries({ en, fr })) {
    const name = told.trim().slice(0, LONGEST.name)
    if (name) names[language] = name
  }
  return names
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Nutri-Score (a to e), how processed it is (1 to 4) and the allergens, only what the label states: an empty list means
// that nobody entered it, so it is left out.
function scoresOf(product: OffProduct): FoodScores {
  const nutriscore = product.nutriscore_grade.toLowerCase()
  const nova = product.nova_group ?? 0
  const allergens = allergensFromTags(product.allergens_tags)
  const traces = allergensFromTags(product.traces_tags).filter((name) => !allergens.includes(name))
  return {
    ...(/^[a-e]$/.test(nutriscore) ? { nutriscore } : {}),
    ...([1, 2, 3, 4].includes(nova) ? { nova } : {}),
    ...(allergens.length ? { allergens } : {}),
    ...(traces.length ? { traces } : {}),
  }
}
