import type { Fixed } from '@/shared/core/fixed'
import type { FoodIcon } from '@/shared/enums/foodIcons'
import type { NutrientMap } from '@/shared/schemas/nutrients/nutrientMap'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type DrinkId =
  'water' | 'sparkling' | 'tea' | 'coffee' | 'soda' | 'diet' | 'juice' | 'energy' | 'beer' | 'wine' | 'spirits'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface FoodDrinkKind {
  id: DrinkId
  icon: FoodIcon | 'bolt'
  sizes: readonly number[]
  per100: NutrientMap
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const NOTHING: Fixed<NutrientMap> = {
  energy: 0,
  protein: 0,
  carbohydrate: 0,
  sugars: 0,
  fibre: 0,
  fat: 0,
  alcohol: 0,
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const FOOD_DRINK_WATER: Fixed<FoodDrinkKind> = {
  id: 'water',
  icon: 'water',
  sizes: [250, 330, 500, 750, 1000],
  per100: NOTHING,
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const FOOD_DRINKS: Fixed<FoodDrinkKind[]> = [
  FOOD_DRINK_WATER,
  { id: 'sparkling', icon: 'milk', sizes: [250, 330, 500, 1000], per100: NOTHING },
  {
    id: 'tea',
    icon: 'tea',
    sizes: [200, 300, 500],
    per100: { ...NOTHING, energy: 1, carbohydrate: 0.3, caffeine: 20 },
  },
  {
    id: 'coffee',
    icon: 'coffee',
    sizes: [30, 150, 250, 350],
    per100: { ...NOTHING, energy: 1, protein: 0.1, caffeine: 40 },
  },
  {
    id: 'soda',
    icon: 'soda',
    sizes: [250, 330, 500],
    per100: { ...NOTHING, energy: 42, carbohydrate: 10.6, sugars: 10.6 },
  },
  { id: 'diet', icon: 'soda', sizes: [250, 330, 500], per100: { ...NOTHING, energy: 0.3 } },
  {
    id: 'juice',
    icon: 'juice',
    sizes: [200, 250, 330],
    per100: { ...NOTHING, energy: 45, protein: 0.7, carbohydrate: 10.4, sugars: 8.4, fibre: 0.2, fat: 0.2 },
  },
  {
    id: 'energy',
    icon: 'bolt',
    sizes: [250, 355, 500],
    per100: { ...NOTHING, energy: 45, carbohydrate: 11, sugars: 11, caffeine: 32 },
  },
  {
    id: 'beer',
    icon: 'beer',
    sizes: [330, 500],
    per100: { ...NOTHING, energy: 43, protein: 0.5, carbohydrate: 3.6, alcohol: 3.9 },
  },
  {
    id: 'wine',
    icon: 'wine',
    sizes: [100, 150, 200],
    per100: { ...NOTHING, energy: 83, protein: 0.1, carbohydrate: 2.6, sugars: 0.8, alcohol: 10.6 },
  },
  { id: 'spirits', icon: 'cocktail', sizes: [20, 40], per100: { ...NOTHING, energy: 231, alcohol: 33.4 } },
]
