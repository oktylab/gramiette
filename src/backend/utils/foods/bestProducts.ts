import type { NormalizedFood } from '@/backend/schemas/foods/normalizedFood'
import { searchKey } from '@/shared/utils/text'
import { FOUND_PRODUCTS } from '@/backend/config/foods/foodSearch'
import { STOPWORDS } from '@/backend/config/foods/foodWords'
import { englishFor, searchWords, singular } from './searchWords'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface FoundProduct {
  food: NormalizedFood
  popularity: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Scored {
  food: NormalizedFood
  trouble: number
  misfit: number
  abroad: number
  score: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function bestProducts(
  found: FoundProduct[],
  q: string,
  country: string | null,
  limit: number,
): NormalizedFood[] {
  const { blend } = FOUND_PRODUCTS
  const byPopularity = new Map(found.toSorted((a, b) => b.popularity - a.popularity).map((product, i) => [product, i]))
  const scored = found.map((product, i) => ({
    food: product.food,
    trouble: trouble(product.food),
    misfit: misfit(product.food, q),
    abroad: country && !product.food.countries?.includes(country) ? 1 : 0,
    score: 1 / (blend + i) + 1 / (blend + (byPopularity.get(product) ?? 0)),
  }))
  const usual = usualEnergy(scored)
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
function trouble({ nutrients, qualityFlags }: NormalizedFood): number {
  if (nutrients.energy === undefined) return 3
  if (qualityFlags.includes('implausible')) return 2
  return qualityFlags.includes('energy_inconsistent') ? 1 : 0
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
function usualEnergy(scored: Scored[]): number | null {
  const kcal = scored
    .filter((product) => product.misfit === 0 && product.trouble === 0)
    .flatMap(({ food }) => food.nutrients.energy ?? [])
    .toSorted((a, b) => a - b)
  return kcal.length < FOUND_PRODUCTS.enoughToCompare ? null : (kcal[Math.floor(kcal.length / 2)] ?? null)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isOther({ food }: Scored, usual: number | null): boolean {
  const { energy } = food.nutrients
  const { far } = FOUND_PRODUCTS
  return !!usual && energy !== undefined && (energy > usual * far || energy < usual / far)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function onceEach(best: NormalizedFood[]): NormalizedFood[] {
  const seen = new Set<string>()
  return best.filter((food) => {
    const key = `${searchKey(food.name) || food.sourceId}|${searchKey(food.brand ?? '')}`
    const isNew = !seen.has(key)
    seen.add(key)
    return isNew
  })
}
