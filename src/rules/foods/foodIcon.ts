import { FOOD_ICONS, type FoodIcon } from '@/domain/foodIcons'
import { FOOD_GROUPS, type FoodGroup } from '@/domain/foodGroups'
import { plainText } from '@/domain/plainText'
import file from '../../../data/reference/food-words.json'

const BY_GROUP: Record<FoodGroup, FoodIcon> = {
  vegetables: 'vegetable',
  fruit: 'apple',
  legumes: 'bean',
  nuts: 'nut',
  grains: 'grain',
  bakery: 'bread',
  dairy: 'milk',
  meat: 'steak',
  coldcuts: 'sausage',
  fish: 'fish',
  dishes: 'dish',
  soups: 'sauce',
  snacks: 'pretzel',
  sweets: 'candy',
  fats: 'oil',
  spices: 'spice',
  drinks: 'soda',
  baby: 'baby',
}

// In these groups the word means something else: a loaf among the cold cuts is no bread.
const NOT_IN: Partial<Record<FoodGroup, FoodIcon[]>> = {
  bakery: ['chocolate', 'grain', 'milk'],
  coldcuts: ['bread', 'cake', 'dessert', 'olive'],
  drinks: ['apple', 'berry', 'cherry', 'citrus', 'grain', 'grape', 'leafy', 'peach', 'pepper', 'pineapple'],
  fruit: ['block', 'cocktail'],
  spices: ['dish', 'nut', 'pepper'],
  vegetables: ['chocolate', 'nut', 'water'],
}

// Says how much fat it has or what it lacks, not what it is.
const NOISE =
  /[\d.,]* ?% (?:milk )?fat(?: in dry matter)?|(?:reduced|low|lower|high|full|non|half)[ -]?fat|[a-z]+-free|sweet[ -]and[ -]sour|cracker barrel|olive garden/g

// After one of these a name goes on about something else: "beans without salt", "tuna in oil", "soupe de poisson".
const ASIDE = ['with', 'without', 'no', 'not', 'in', 'for', 'avec', 'sans', 'pour']
const REST = [
  ...ASIDE,
  'w',
  'from',
  'and',
  'on',
  'plus',
  'as',
  'au',
  'aux',
  'a la',
  'a l',
  'de',
  'du',
  'des',
  'd',
  'et',
  'en',
]

type Words = Partial<Record<FoodIcon, string>>
type Find = (part: string, not: FoodIcon[]) => FoodIcon | null

// Words in English and French, in the singular, without accents and hyphens.
// "chicken soup" and "soup with chicken" are both a soup
const deciding = finder(file.deciding, ASIDE)
// the last one is the food, the others say what kind: "chocolate milk", "milk chocolate"
const naming = finder(file.naming, REST)
// a whole shelf, when no part of the name says more: "Nuts, coconut meat" is a coconut
const shelf = finder(file.shelves, REST)
// "Carré de l'Est cheese": the food comes after all, if it is not what others are made with
const aside = finder({ ...file.naming, milk: '', oil: '', salt: '', sauce: '', water: '' }, [])

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Which drawing a food gets, from its name in English or French and what it is said to be. There is always one.
export function foodIcon(name: string, category?: string | null): FoodIcon {
  const group = FOOD_GROUPS.find((known) => known === category)
  if (group) return iconInName(name, NOT_IN[group]) ?? BY_GROUP[group]
  // a product says in English what it is, whatever language its name is in
  return iconInName(category ?? '') ?? iconInName(name) ?? 'dish'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Null when the name says nothing.
function iconInName(name: string, not: FoodIcon[] = []): FoodIcon | null {
  const parts = partsOf(name)
  return (
    first(parts, (part) => deciding(part, not) ?? naming(part, not)) ??
    first(parts, (part) => shelf(part, not)) ??
    first(parts, (part) => aside(part, not))
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function first(parts: string[], find: (part: string) => FoodIcon | null): FoodIcon | null {
  for (const part of parts) {
    const icon = find(part)
    if (icon) return icon
  }
  return null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// "Pepper (sweet), red" is "pepper", then "red", then "sweet".
function partsOf(name: string): string[] {
  const plain = plainText(name).replaceAll(NOISE, ' ')
  const inside = [...plain.matchAll(/\(([^)]*)/g)].map(([, text = '']) => text)
  return [plain.replaceAll(/\([^)]*\)?/g, ' '), ...inside]
    .flatMap((text) => text.split(/[,;:/]/))
    .map((part) =>
      part
        .replaceAll(/[^a-z&]/g, ' ')
        .replaceAll(/\s+/g, ' ')
        .trim(),
    )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The last word of the list that begins before one of `stops`.
function finder(words: Words, stops: string[]): Find {
  const known = FOOD_ICONS.flatMap((icon) =>
    (words[icon] ?? '').split(',').flatMap((word) => (word.trim() ? [{ icon, word: word.trim() }] : [])),
  ).toSorted((a, b) => b.word.length - a.word.length)
  const any = new RegExp(`\\b(?:${known.map(({ word }) => `(${word}(?:e?s|x)?)`).join('|')})\\b`, 'g')
  const stop = new RegExp(`(?:^| )(?:${stops.join('|')}) `)
  return (part, not) => {
    const at = stops.length ? (stop.exec(part)?.index ?? Infinity) : Infinity
    const icons = [...part.matchAll(any)]
      .filter(({ index }) => index < at)
      .flatMap((match) => known[match.slice(1).findIndex(Boolean)]?.icon ?? [])
    return icons.findLast((icon) => !not.includes(icon)) ?? null
  }
}
