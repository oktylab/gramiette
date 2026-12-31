import type { FoundProduct } from '@/backend/utils/foods/bestProducts'
import { foodOf } from './food'
import { NewHit, OldHit } from '@/backend/schemas/foods/openFoodFacts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function fromNewSearch(hits: unknown[]): FoundProduct[] {
  return hits.flatMap((hit) => {
    const { data } = NewHit.safeParse(hit)
    if (!data) return []
    const { brands, categories, allergens, traces, countries, popularity_key: popularity, ...rest } = data
    const food = foodOf({
      ...rest,
      product_name_en: rest.lang === 'en' || !rest.product_name ? rest.product_name_en : '',
      brands: brands.map(brandOf).join(','),
      categories_tags: categories,
      countries_tags: countries,
      allergens_tags: allergens,
      traces_tags: traces,
      nutrition_data_prepared_per: '',
      nutrition: [],
    })
    return food ? { food: partial(food), popularity: popularity ?? 0 } : []
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function fromOldSearch(hits: unknown[]): FoundProduct[] {
  return hits.flatMap((hit) => {
    const { data } = OldHit.safeParse(hit)
    const food = data ? foodOf(data) : null
    if (!data || !food) return []
    const prepared = food.qualityFlags.includes('prepared')
    return { food: prepared ? partial(food) : food, popularity: data.popularity_key ?? 0 }
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function partial(food: FoundProduct['food']): FoundProduct['food'] {
  return { ...food, qualityFlags: [...food.qualityFlags, 'partial'] }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function brandOf(tag: string): string {
  const name = tag
    .replace(/^[a-z]{2}:/, '')
    .replaceAll(',', ' ')
    .trim()
  return name === name.toLowerCase() ? name.replace(/(^|\s)\p{L}/gu, (letter) => letter.toUpperCase()) : name
}
