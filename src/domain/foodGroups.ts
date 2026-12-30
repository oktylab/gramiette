export const FOOD_GROUPS = [
  'vegetables',
  'fruit',
  'legumes',
  'nuts',
  'grains',
  'bakery',
  'dairy',
  'meat',
  'coldcuts',
  'fish',
  'dishes',
  'soups',
  'snacks',
  'sweets',
  'fats',
  'spices',
  'drinks',
  'baby',
] as const

export type FoodGroup = (typeof FOOD_GROUPS)[number]
