import type { FoodIcon } from '@/domain/foodIcons'
import type { NutrientMap } from '@/domain/nutrients'

type DrinkId =
  'water' | 'sparkling' | 'tea' | 'coffee' | 'soda' | 'diet' | 'juice' | 'energy' | 'beer' | 'wine' | 'spirits'

export interface DrinkKind {
  id: DrinkId
  /** its drawing among those of the foods, where the one of milk is a bottle; a bolt is none of them */
  icon: FoodIcon | 'bolt'
  /** ml that are offered */
  sizes: number[]
  /** in 100 ml */
  per100: NutrientMap
}

// Known to be 0, which is more than not knowing it: a glass of water leaves no gap in the day.
const NOTHING: NutrientMap = {
  energy: 0,
  protein: 0,
  carbohydrate: 0,
  sugars: 0,
  fibre: 0,
  fat: 0,
  alcohol: 0,
}

const drink = (id: DrinkId, icon: DrinkKind['icon'], sizes: number[], has?: NutrientMap): DrinkKind => ({
  id,
  icon,
  sizes,
  per100: { ...NOTHING, ...has },
})

export const WATER = drink('water', 'water', [250, 330, 500, 750, 1000])

// What such a drink usually has, from USDA FoodData Central and rounded. A scanned one is exact.
export const DRINKS: DrinkKind[] = [
  WATER,
  drink('sparkling', 'milk', [250, 330, 500, 1000]),
  drink('tea', 'tea', [200, 300, 500], { energy: 1, carbohydrate: 0.3, caffeine: 20 }),
  drink('coffee', 'coffee', [30, 150, 250, 350], { energy: 1, protein: 0.1, caffeine: 40 }),
  drink('soda', 'soda', [250, 330, 500], { energy: 42, carbohydrate: 10.6, sugars: 10.6 }),
  drink('diet', 'soda', [250, 330, 500], { energy: 0.3 }),
  drink('juice', 'juice', [200, 250, 330], {
    energy: 45,
    protein: 0.7,
    carbohydrate: 10.4,
    sugars: 8.4,
    fibre: 0.2,
    fat: 0.2,
  }),
  drink('energy', 'bolt', [250, 355, 500], {
    energy: 45,
    carbohydrate: 11,
    sugars: 11,
    caffeine: 32,
  }),
  drink('beer', 'beer', [330, 500], { energy: 43, protein: 0.5, carbohydrate: 3.6, alcohol: 3.9 }),
  drink('wine', 'wine', [100, 150, 200], {
    energy: 83,
    protein: 0.1,
    carbohydrate: 2.6,
    sugars: 0.8,
    alcohol: 10.6,
  }),
  drink('spirits', 'cocktail', [20, 40], { energy: 231, alcohol: 33.4 }),
]

// Water is water: its values are no guess.
export const isPlain = ({ per100 }: DrinkKind): boolean => per100.energy === 0
