import { DENSITY } from '../config/density'
import type { FoodTableId } from '@/shared/enums/foodSources'
import { LICENSES } from '@/backend/config/foods/licenses'
import type { NormalizedFood } from '@/backend/schemas/foods/normalizedFood'
import type { NutrientValues } from '@/shared/schemas/nutrients/nutrientMap'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function tableFood(
  source: FoodTableId,
  { nutrients, flags }: NutrientValues,
  food: Pick<NormalizedFood, 'sourceId' | 'name' | 'icon'> & Partial<NormalizedFood>,
): NormalizedFood {
  const licence = LICENSES[source]
  return {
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const likelyDensity = (density: number): boolean => density > DENSITY.least && density < DENSITY.most
