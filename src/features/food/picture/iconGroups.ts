import { FOOD_ICONS, type FoodIcon } from '@/domain/foodIcons'

// The kinds, each with the drawing it begins with in the list of all.
const BEGINS = [
  ['fruit', 'apple'],
  ['vegetables', 'carrot'],
  ['cupboard', 'bean'],
  ['bakery', 'baguette'],
  ['dairy', 'block'],
  ['meat', 'crab'],
  ['dishes', 'burger'],
  ['sweets', 'candy'],
  ['seasoning', 'oil'],
  ['drinks', 'beer'],
  ['others', 'baby'],
] as const satisfies readonly (readonly [string, FoodIcon])[]

export const ICON_GROUPS = BEGINS.map(([id, first], at) => {
  const next = BEGINS[at + 1]?.[1]
  const end = next && FOOD_ICONS.indexOf(next)
  return { id, icons: FOOD_ICONS.slice(FOOD_ICONS.indexOf(first), end) }
})
