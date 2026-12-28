import { describe, expect, it } from 'vitest'
import { foodOf } from '@/clients/openFoodFacts/food'
import { OffProduct } from '@/clients/openFoodFacts/product'
import type { NormalizedFood } from '@/domain/food'
import { offFood, recordedProduct, type Told } from '../../builders/offProducts'

const NUTELLA = recordedProduct('off-3017620422003.json')
const product = (more: Told): NormalizedFood =>
  offFood({
    code: '3560071234560',
    product_name: 'Biscuits',
    lang: 'en',
    nutriments: { 'energy-kcal_100g': 100, proteins_100g: 5 },
    ...more,
  })

describe('a product of Open Food Facts', () => {
  it('has its values per 100 g, with where they come from and the licences', () => {
    const { nutrients, ...nutella } = offFood(NUTELLA)
    expect(nutella).toMatchObject({
      sourceId: '3017620422003',
      brand: 'Nutella',
      countries: ['FR'],
      license: 'ODbL-1.0',
      imageLicense: 'CC-BY-SA-3.0',
      sourceUrl: 'https://world.openfoodfacts.org/product/3017620422003',
      basisUnit: 'g',
      packageUnit: 'g',
    })
    // what the label leaves out is unknown, and what it calls zero is zero
    expect(nutrients).toMatchObject({ energy: 539, sugars: 56.3, saturated_fat: 10.6, fibre: 0 })
    expect(nutrients.calcium).toBeUndefined()
  })

  it('is measured in ml when it is a drink, and has its can as a serving', () => {
    const { nutrients, servings, ...cola } = offFood(recordedProduct('off-5449000000996.json'))
    expect(cola).toMatchObject({ basisUnit: 'ml', packageUnit: 'ml', barcode: '5449000000996' })
    expect(nutrients).toMatchObject({ energy: 42.4, sugars: 10.6 })
    expect(servings).toMatchObject([{ quantity: 330, unit: 'ml' }])
  })

  it.each([
    [
      { nutriscore_grade: 'C', nova_group: 1 },
      { nutriscore: 'c', nova: 1 },
    ],
    [{ nutriscore_grade: 'not-applicable', nova_group: 0 }, {}],
    [{ nutriscore_grade: 'f', nova_group: '3' }, { nova: 3 }],
  ])('%j is graded %j', (grades, scores) => {
    expect(product(grades).scores).toEqual(scores)
  })

  it('names its allergens once, traces apart, and an unknown one as it is written', () => {
    const allergens = { allergens_tags: ['en:soybeans', 'es:altramuz', 'es:setas', 'en:soybeans'] }
    const traces = { traces_tags: ['en:soybeans', 'en:eggs'] }
    expect(product({ ...allergens, ...traces }).scores).toEqual({
      allergens: ['soybeans', 'lupin', 'es:setas'],
      traces: ['eggs'],
    })
    expect(product({ allergens_tags: [], traces_tags: [] }).scores).toEqual({})
  })

  it('without values says so, and without a name or a code is none', () => {
    expect(product({ nutriments: {} })).toMatchObject({ nutrients: {}, qualityFlags: ['no_nutrition_data'] })
    for (const missing of [{ product_name: '' }, { code: '' }])
      expect(foodOf(OffProduct.parse({ code: '3560071234560', product_name: 'Muesli', ...missing }))).toBeNull()
  })

  it('reads what a field holds instead of what it should as nothing', () => {
    const odd = product({
      brands: null,
      categories_tags: 'drinks',
      serving_quantity: {},
      quantity: ['1 L'],
      lang: null,
    })
    expect(odd).toMatchObject({ brand: null, category: null, servings: [], basisUnit: 'g', language: null })
    expect(product({ nutriments: 'none' }).nutrients).toEqual({})
    expect(product({ nutriments: { proteins_100g: '5,5', fat_100g: 'much', sugars_100g: -1 } }).nutrients).toEqual({
      protein: 5.5,
    })
  })
})

describe('its name', () => {
  it('is one the app speaks when the product has one, and else its own', () => {
    const yogurt = { lang: 'ro', product_name: 'Iaurt natural' }
    expect(product({ ...yogurt, product_name_en: 'Plain yogurt' }).name).toBe('Plain yogurt')
    expect(product(yogurt).name).toBe('Iaurt natural')
    const french = { lang: 'fr', product_name: 'Yaourt nature', product_name_en: 'Plain yogurt' }
    expect(product(french)).toMatchObject({ name: 'Yaourt nature', names: { en: 'Plain yogurt' } })
  })

  it('is kept in each language of the app', () => {
    const milk = { product_name: 'Vollmilch', product_name_de: 'Vollmilch', product_name_en: ' ' }
    expect(product({ ...milk, product_name_fr: 'Lait entier' }).names).toEqual({ fr: 'Lait entier' })
  })
})

describe('values that cannot be true', () => {
  it.each([
    ['more sugar than carbohydrate', { carbohydrates_100g: 10, sugars_100g: 40 }],
    ['more saturated fat than fat', { fat_100g: 3, 'saturated-fat_100g': 9 }],
    ['more than 100 g in 100 g', { fat_100g: 40, carbohydrates_100g: 50, proteins_100g: 30 }],
    ['more calories than lard', { 'energy-kcal_100g': 950 }],
    ['kJ typed as kcal', { 'energy-kcal_100g': 2046, proteins_100g: 6 }],
  ])('%s is marked', (_, nutriments) => {
    expect(product({ nutriments: { 'energy-kcal_100g': 300, ...nutriments } }).qualityFlags).toContain('implausible')
  })

  it('rounding on a label is no mistake', () => {
    const rounded = { 'energy-kcal_100g': 400, carbohydrates_100g: 99.5, sugars_100g: 100 }
    expect(product({ nutriments: rounded }).qualityFlags).not.toContain('implausible')
  })
})
