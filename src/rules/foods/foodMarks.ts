import { type FoodTableId, tableOrder } from '@/config/foodSources'
import { NEUTRAL_WORDS, STAPLE_WORDS, STAPLES_OF, UNUSUAL_FORMS, UNUSUAL_OF } from '@/config/foodWords'
import type { FoundFood, SearchWords } from '@/domain/foodSearch'
import { searchKey } from '@/domain/searchKey'
import { searchWords, singular } from './searchWords'

export type Mark = (food: FoundFood) => number

export interface SearchOrder {
  /** the person's language */
  locale?: string
  byProtein?: boolean
}

// Broken records and water have almost none and do not get to win.
const LEAST_ENERGY = 10
// enough of a word to know it by: "froze" is in "frozen"
const STEM = 5

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The comparisons of one search. The first one that decides wins, and the lower mark comes first.
export function foodMarks(typed: string, { locale, byProtein = false }: SearchOrder): Mark[] {
  const words = searchWords(typed)
  return [
    ({ match }) => Number(!match),
    ...(byProtein ? [proteinForEnergy] : []),
    // what this person really eats beats any guess
    ({ eaten }) => -eaten,
    uselessProduct,
    notInBrand(words),
    toTranslate(locale),
    unusualForm(words),
    startOfName(words, typed, locale),
    firstWord(words),
    placeOfTable(locale),
    wordsBeside(words),
    stapleWords(words),
    ({ alike }) => -alike,
    ({ own, name }) => (own ?? name).length,
    ({ completeness }) => -completeness,
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Who lifts asks which of these gives the most protein for its energy.
function proteinForEnergy({ energy, protein }: FoundFood): number {
  return energy !== null && energy >= LEAST_ENERGY && protein !== null ? -protein / energy : 1
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Values that cannot be true, or none, help nobody who picks from a list.
function uselessProduct({ source, energy, implausible }: FoundFood): number {
  return Number(source === 'off' && (energy === null || implausible))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Brands hide words: "Milka" is no milk. Each word, or its English, has to stand there whole.
function notInBrand({ tokens, english }: SearchWords): Mark {
  const ways = tokens.map((token, i) =>
    [token, english[i] ?? token].map((way) => way.split(' ').map((word) => new RegExp(`\\b${eitherNumber(word)}\\b`))),
  )
  return ({ source, searchText }) =>
    Number(source === 'off' && !ways.every((way) => way.some((words) => words.every((word) => word.test(searchText)))))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The person's own foods are in their language whatever it says.
function toTranslate(locale: string | undefined): Mark {
  return ({ mine, own, language }) =>
    Number(locale !== undefined && !mine && own === null && language !== null && language !== locale)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// "chicken breast" means the meat, not a fried coated one or a salad, unless that was typed.
function unusualForm({ key, english }: SearchWords): Mark {
  const forms = [...UNUSUAL_FORMS, ...(UNUSUAL_OF.get(english[0] ?? '') ?? [])].filter(
    (form) => ![key, ...english].some((asked) => asked.includes(form.slice(0, STEM))),
  )
  const unusual = new RegExp(`\\b(?:${forms.join('|')})(?:s|es|d|ed)?\\b`)
  return ({ searchText }) => Number(unusual.test(searchText))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What was typed beats its translation, and a whole name beats the start of one: "pomme" is the name of an apple and
// the start of "Pommes frites".
function startOfName({ key, english }: SearchWords, typed: string, locale: string | undefined): Mark {
  const asTyped = startsWith(key)
  const inEnglish = startsWith(english.join(' '))
  const whole =
    locale && locale !== 'en' ? new RegExp(`^${eitherNumber(spoken(typed))}\\s*(?:,|\\(|$|sans précision)`) : /(?!)/
  const marks: [holds: (food: FoundFood) => boolean, mark: number][] = [
    [({ own }) => whole.test(spoken(own ?? '')), -3],
    [(food) => asTyped.test(withoutCommas(food)), -2],
    [(food) => inEnglish.test(withoutCommas(food)), -1],
  ]
  return (food) => marks.find(([holds]) => holds(food))?.[1] ?? 0
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// "milk whole" lists milk before "Yogurt, whole milk".
function firstWord({ tokens, english }: SearchWords): Mark {
  const ways = [tokens[0] ?? '', english[0] ?? ''].map(startsWith)
  return (food) => Number(!ways.some((way) => way.test(withoutCommas(food))))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The same food in several tables: the best copy first. Products and own foods stand with the American table.
function placeOfTable(locale: string | undefined): Mark {
  const tables: readonly string[] = tableOrder(locale)
  const other = tables.indexOf('usda' satisfies FoodTableId)
  return ({ source }) => (tables.includes(source) ? tables.indexOf(source) : other)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How many words of the name are neither typed nor plain: "egg" means "Egg, whole, raw" before "Egg, duck, whole, raw".
//
// Origin: OpenNutriTracker, GPL-3.0. Of one family, the food with the shortest description is the everyday one
// (its resolver_relevance.dart).
function wordsBeside({ tokens, english }: SearchWords): Mark {
  const plain = [...tokens, ...english.flatMap((words) => words.split(' ')), ...staplesFor(english), ...NEUTRAL_WORDS]
  const known = new Set(plain.flatMap((word) => [word, singular(word)]))
  return ({ own, name }) =>
    searchKey(own ?? name)
      .split(/[ ,]+/)
      .filter((word) => word && !known.has(word) && !known.has(singular(word))).length
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// "chicken" means a raw breast, "oats" rolled ones, a "banana" a ripe one.
function stapleWords({ key, english }: SearchWords): Mark {
  const staples = new Set(staplesFor(english).filter((word) => !key.includes(word)))
  return ({ searchText }) => -(searchText.match(/[a-z0-9%]+/g) ?? []).filter((word) => staples.has(word)).length
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function staplesFor(english: string[]): string[] {
  return [...STAPLE_WORDS, ...(STAPLES_OF.get(english[0]?.split(' ')[0] ?? '') ?? [])]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Word by word: "chicken breast" is the start of "Chicken, breast, raw", and "salmon" is not that of "Salmonberries".
function startsWith(words: string): RegExp {
  return new RegExp(`^${eitherNumber(words)}\\b`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function withoutCommas({ searchText }: FoundFood): string {
  return searchText.replaceAll(',', '')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// These words in this order, each alone or in the plural.
function eitherNumber(words: string): string {
  return words
    .split(' ')
    .map((word) => `${singular(word).replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)}(?:s|x|es)?`)
    .join(' ')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Accents tell "pâtes" from "pâtés"; the sign in "d'avoine" is left out by many.
function spoken(words: string): string {
  return words.toLowerCase().replace(/['’]/g, ' ').replace(/\s+/g, ' ').trim()
}
