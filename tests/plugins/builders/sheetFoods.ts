import type { FoodSheetFood } from '@/frontend/utils/foods/foodSheetFood'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function sheetFood(over: Partial<FoodSheetFood> = {}): FoodSheetFood {
  return {
    foodId: 'f1',
    name: 'Oats',
    brand: null,
    icon: 'cereal',
    source: 'usda',
    basis: { basisUnit: 'g', nutrients: { energy: 380, protein: 13 } },
    license: null,
    attribution: null,
    ...over,
  }
}
