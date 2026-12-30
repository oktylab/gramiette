import type { SheetFood } from '@/components/food/item/sheetFood'

export function sheetFood(over: Partial<SheetFood> = {}): SheetFood {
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
