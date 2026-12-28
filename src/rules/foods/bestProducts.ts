// Origin: OpenNutriTracker, GPL-3.0. Weighing by how often a product was scanned (its products_repository.dart).
import { STOPWORDS } from '@/config/foodWords'
import type { NormalizedFood } from '@/domain/food'
import { searchKey } from '@/domain/searchKey'
import { englishFor } from './frenchTerms'
import { searchWords, singular } from './searchWords'

export interface FoundProduct {
  food: NormalizedFood
  /** how much it is scanned and how well it is kept, in Open Food Facts' own measure; more is better */
  popularity: number
}

// OpenNutriTracker found that the search's own order buries what everybody buys under copies nobody filled in, and joins
// it with how often a product was scanned. Its constant is kept: a smaller one lets the search's order win, a larger one
// the popularity; at 10 "oat milk" stays oat milk and Nutella is Nutella. The country is a group of its own here.
const BLEND = 10
// So many times the usual, or that part of it, is another thing: skimmed and whole milk are 2 apart.
const FAR = 4
const ENOUGH_TO_COMPARE = 5

interface Scored {
  food: NormalizedFood
  trouble: number
  misfit: number
  abroad: number
  score: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The best first: values that can be used, a name that is or starts with what was typed, the usual thing of that name,
// the person's country, then the blend of both orders. `found` is in the order of the search.
export function bestProducts(
  found: FoundProduct[],
  q: string,
  country: string | null,
  limit: number,
): NormalizedFood[] {
  const byPopularity = new Map(found.toSorted((a, b) => b.popularity - a.popularity).map((product, i) => [product, i]))
  const scored = found.map((product, i) => ({
    food: product.food,
    trouble: trouble(product.food),
    misfit: misfit(product.food, q),
    abroad: country && !product.food.countries?.includes(country) ? 1 : 0,
    score: 1 / (BLEND + i) + 1 / (BLEND + (byPopularity.get(product) ?? 0)),
  }))
  const usual = usualEnergy(scored)
  // "called that" and "starts with that" are one: "Milk 2%" is milk
  const kind = (product: Scored): number => Math.max(1, product.misfit)
  scored.sort(
    (a, b) =>
      a.trouble - b.trouble ||
      kind(a) - kind(b) ||
      Number(isOther(a, usual)) - Number(isOther(b, usual)) ||
      a.abroad - b.abroad ||
      a.misfit - b.misfit ||
      b.score - a.score,
  )
  return onceEach(scored.map(({ food }) => food)).slice(0, limit)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How far its values can be used: 0 yes, 1 calories that do not fit the rest, 2 impossible ones, 3 none.
function trouble({ nutrients, qualityFlags }: NormalizedFood): number {
  if (nutrients.energy === undefined) return 3
  if (qualityFlags.includes('implausible')) return 2
  return qualityFlags.includes('energy_inconsistent') ? 1 : 0
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How well its name fits what was typed: 0 it is called that, 1 it starts with it, 2 its name or brand has every word,
// 3 not. Whole words only: "milk" is not in "Milka". The service itself finds a hundred things for "milk" and puts a
// Kinder egg among the first, for a word somewhere in its record.
function misfit(food: NormalizedFood, q: string): number {
  const typed = searchWords(q).tokens
  const plain = typed.flatMap(wordsOf)
  const brand = wordsOf(food.brand)
  const names = [food.name, ...Object.values(food.names ?? {})].map(wordsOf)
  const same = (name: string[]): boolean => name.length === plain.length && plain.every((word) => name.includes(word))
  if (names.some((name) => same(name) || same([...name, ...brand]))) return 0
  if (names.some((name) => plain.every((word, i) => name[i] === word))) return 1
  const all = new Set([...names.flat(), ...brand])
  const has = (term: string): boolean => wordsOf(term).every((word) => all.has(word))
  return typed.every((word) => [word, ...englishFor(word)].some(has)) ? 2 : 3
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function wordsOf(text: string | null | undefined): string[] {
  return searchKey(text)
    .split(/[ ,.+]+/)
    .filter((word) => word && !STOPWORDS.has(word))
    .map(singular)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What most products of that very name are, by their calories: among things called "Milk" are chocolates.
function usualEnergy(scored: Scored[]): number | null {
  const kcal = scored
    .filter((product) => product.misfit === 0 && product.trouble === 0)
    .flatMap(({ food }) => food.nutrients.energy ?? [])
    .toSorted((a, b) => a - b)
  return kcal.length < ENOUGH_TO_COMPARE ? null : (kcal[Math.floor(kcal.length / 2)] ?? null)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isOther({ food }: Scored, usual: number | null): boolean {
  const { energy } = food.nutrients
  return !!usual && energy !== undefined && (energy > usual * FAR || energy < usual / FAR)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One product often has several records, one per barcode, with the same name and brand: only the best one stays. No brand
// is no proof that two of them are one product, unless both say nothing.
function onceEach(best: NormalizedFood[]): NormalizedFood[] {
  const seen = new Set<string>()
  return best.filter((food) => {
    const key = `${searchKey(food.name) || food.sourceId}|${searchKey(food.brand ?? '')}`
    const isNew = !seen.has(key)
    seen.add(key)
    return isNew
  })
}
