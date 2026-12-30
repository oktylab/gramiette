import type { FoodTableId } from '@/config/foodSources'
import { LICENSES } from '@/config/licenses'
import type { NormalizedFood } from '@/domain/food'
import type { Values } from './columns'

const UNSAID = {
  brand: null,
  category: null,
  barcode: null,
  barcodeAliases: [],
  packageQuantity: null,
  packageUnit: null,
  ingredientsText: null,
  imageUrl: null,
  imageLicense: null,
  servings: [],
  density: null,
  sourceUpdatedAt: null,
} satisfies Partial<NormalizedFood>

export function tableFood(
  source: FoodTableId,
  { nutrients, flags }: Values,
  food: Pick<NormalizedFood, 'sourceId' | 'name' | 'icon'> & Partial<NormalizedFood>,
): NormalizedFood {
  const licence = LICENSES[source]
  return {
    ...UNSAID,
    source,
    license: licence.id,
    attribution: licence.attribution,
    sourceUrl: licence.url,
    language: 'en',
    defaultServingId: food.servings?.[0]?.id ?? null,
    basisUnit: 'g',
    nutrients,
    nutrientFlags: flags,
    qualityFlags: [],
    ...food,
  }
}
