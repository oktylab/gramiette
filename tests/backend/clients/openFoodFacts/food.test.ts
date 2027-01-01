import { describe, expect, it as base } from 'vitest'
import { foodOf } from '@/backend/clients/openFoodFacts/food'
import { OffProduct } from '@/backend/schemas/foods/openFoodFacts'
import { offFood, recordedProduct, type Told } from '../../../plugins/builders/offProducts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('product', () => (more: Told) => {
  const biscuits = { code: '3560071234560', product_name: 'Biscuits', lang: 'en' }
  return offFood({ ...biscuits, nutriments: { 'energy-kcal_100g': 100, proteins_100g: 5 }, ...more })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a product of Open Food Facts', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has its values per 100 g or 100 ml, where they come from and the licences', () => {
    const { nutrients, ...nutella } = offFood(recordedProduct('off-3017620422003.json'))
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
    expect(nutrients).toMatchObject({ energy: 539, sugars: 56.3, saturated_fat: 10.6, fibre: 0 })
    expect(nutrients.calcium, 'not on the label').toBeUndefined()
    const cola = offFood(recordedProduct('off-5449000000996.json'))
    expect(cola).toMatchObject({ basisUnit: 'ml', packageUnit: 'ml', barcode: '5449000000996' })
    expect(cola.nutrients).toMatchObject({ energy: 42.4, sugars: 10.6 })
    expect(cola.servings, 'its can').toMatchObject([{ quantity: 330, unit: 'ml' }])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has its grades, and its allergens once, the traces apart and an unknown one as it is written', ({ product }) => {
    const graded = [
      [
        { nutriscore_grade: 'C', nova_group: 1 },
        { nutriscore: 'c', nova: 1 },
      ],
      [{ nutriscore_grade: 'not-applicable', nova_group: 0 }, {}],
      [{ nutriscore_grade: 'f', nova_group: '3' }, { nova: 3 }],
      [{ allergens_tags: [], traces_tags: [] }, {}],
      [
        {
          allergens_tags: ['en:soybeans', 'es:altramuz', 'es:setas', 'en:soybeans'],
          traces_tags: ['en:soybeans', 'en:eggs'],
        },
        { allergens: ['soybeans', 'lupin', 'es:setas'], traces: ['eggs'] },
      ],
    ]
    for (const [told = {}, scores] of graded) expect.soft(product(told).scores, JSON.stringify(told)).toEqual(scores)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has a name in a language the app speaks when there is one, and else its own', ({ product }) => {
    const yogurt = { lang: 'ro', product_name: 'Iaurt natural' }
    expect(product({ ...yogurt, product_name_en: 'Plain yogurt' }).name).toBe('Plain yogurt')
    expect(product(yogurt).name).toBe('Iaurt natural')
    const french = { lang: 'fr', product_name: 'Yaourt nature', product_name_en: 'Plain yogurt' }
    expect(product(french)).toMatchObject({ name: 'Yaourt nature', names: { en: 'Plain yogurt' } })
    const milk = { product_name: 'Vollmilch', product_name_de: 'Vollmilch', product_name_en: ' ' }
    expect(product({ ...milk, product_name_fr: 'Lait entier' }).names).toEqual({ fr: 'Lait entier' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says when it has no values, is none without a name or a code, and lacks what a field holds wrongly', ({
    product,
  }) => {
    expect(product({ nutriments: {} })).toMatchObject({ nutrients: {}, qualityFlags: ['no_nutrition_data'] })
    for (const missing of [{ product_name: '' }, { code: '' }]) {
      const told = OffProduct.parse({ code: '3560071234560', product_name: 'Muesli', ...missing })
      expect(foodOf(told), JSON.stringify(missing)).toBeNull()
    }
    const odd = { brands: null, categories_tags: 'drinks', serving_quantity: {}, quantity: ['1 L'], lang: null }
    const nothing = { brand: null, category: null, servings: [], basisUnit: 'g', language: null }
    expect(product(odd)).toMatchObject(nothing)
    expect(product({ nutriments: 'none' }).nutrients).toEqual({})
    const typed = { proteins_100g: '5,5', fat_100g: 'much', sugars_100g: -1 }
    expect(product({ nutriments: typed }).nutrients).toEqual({ protein: 5.5 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is marked when its values cannot be true, which rounding on a label is not', ({ product }) => {
    const flags = (nutriments: Told): string[] =>
      product({ nutriments: { 'energy-kcal_100g': 300, ...nutriments } }).qualityFlags
    const wrong = {
      'more sugar than carbohydrate': { carbohydrates_100g: 10, sugars_100g: 40 },
      'more saturated fat than fat': { fat_100g: 3, 'saturated-fat_100g': 9 },
      'more than 100 g in 100 g': { fat_100g: 40, carbohydrates_100g: 50, proteins_100g: 30 },
      'more calories than lard': { 'energy-kcal_100g': 950 },
      'kJ typed as kcal': { 'energy-kcal_100g': 2046, proteins_100g: 6 },
    }
    for (const [what, values] of Object.entries(wrong)) expect.soft(flags(values), what).toContain('implausible')
    const rounded = { 'energy-kcal_100g': 400, carbohydrates_100g: 99.5, sugars_100g: 100 }
    expect(flags(rounded)).not.toContain('implausible')
  })
})
