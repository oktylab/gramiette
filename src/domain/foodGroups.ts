// Every food table has groups of its own. They are sorted into this one short list when the catalogue is built, so a shelf
// holds the foods of all of them and has one name per language.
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
