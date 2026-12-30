import file from '@/data/reference/food-words.json'
import { FOOD_GROUPS, type FoodGroup } from '@/domain/foodGroups'
import { FOOD_ICONS, type FoodIcon } from '@/domain/foodIcons'
import { plainText } from '@/domain/text'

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

const NOT_IN: Partial<Record<FoodGroup, FoodIcon[]>> = {
  bakery: ['chocolate', 'grain', 'milk'],
  coldcuts: ['bread', 'cake', 'dessert', 'olive'],
  drinks: ['apple', 'berry', 'cherry', 'citrus', 'grain', 'grape', 'leafy', 'peach', 'pepper', 'pineapple'],
  fruit: ['block', 'cocktail'],
  spices: ['dish', 'nut', 'pepper'],
  vegetables: ['chocolate', 'nut', 'water'],
}

const NOISE =
  /[\d.,]* ?% (?:milk )?fat(?: in dry matter)?|(?:reduced|low|lower|high|full|non|half)[ -]?fat|[a-z]+-free|sweet[ -]and[ -]sour|cracker barrel|olive garden/g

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

const lists: Partial<Record<FoodIcon, string>>[] = [file.naming, file.deciding, file.shelves]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

const deciding = finder(file.deciding, ASIDE)

const naming = finder(file.naming, REST)

const shelf = finder(file.shelves, REST)

const aside = finder({ ...file.naming, milk: '', oil: '', salt: '', sauce: '', water: '' }, [])

type Words = Partial<Record<FoodIcon, string>>

type Find = (part: string, not: FoodIcon[]) => FoodIcon | null

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function foodIcon(name: string, category?: string | null): FoodIcon {
  const group = FOOD_GROUPS.find((known) => known === category)
  if (group) return iconInName(name, NOT_IN[group]) ?? BY_GROUP[group]
  return iconInName(category ?? '') ?? iconInName(name) ?? 'dish'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

const plainWord = (word: string): string =>
  word
    .replaceAll(/\[[^\]]*\]\*?/g, '')
    .replaceAll(/\(\?:([^|)]*)[^)]*\)\??/g, '$1')
    .replaceAll(' ?', ' ')
    .replaceAll(/.\?/g, '')
    .trim()

const WORDS = FOOD_ICONS.map((icon) => {
  const words = lists.flatMap((list) => list[icon]?.split(',') ?? []).map(plainWord)
  return { icon, words: [icon, ...words].filter(Boolean) }
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function iconsNamed(text: string): FoodIcon[] {
  const typed = plainText(text).trim()
  if (!typed) return []
  const hits = WORDS.map(({ icon, words }) => ({
    icon,
    at: words.findIndex((word) => ` ${word}`.includes(` ${typed}`)),
  }))
    .filter(({ at }) => at >= 0)
    .toSorted((a, b) => a.at - b.at)
    .map(({ icon }) => icon)
  const best = foodIcon(typed)
  const isKnown = best !== 'dish' || hits.includes('dish')
  return isKnown ? [best, ...hits.filter((icon) => icon !== best)] : hits
}
