import { searchKey } from '@/domain/searchKey'
import type { LabelRow } from '@/rules/nutrients/forms'
import { GUIDE, type GuideItem } from './guideData'

export interface GuideProduct {
  name: string
  category: string
  ingredients: LabelRow[]
}

const NAMES = new Map(GUIDE.items.map(({ id, match }) => [id, patternOf(match.names)]))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The entries that fit a product, the one it is sold as first; among equals, what can do harm first. A blend can have
// several, and a product the guide does not know has none.
export function guidesFor({ name, category, ingredients }: GuideProduct): GuideItem[] {
  const [first, ...others] = ingredients
  const only = others.length ? undefined : first
  const named = GUIDE.items.filter((item) => says(item, name) || (only && says(item, only.name)))
  const sold = named.length ? named : GUIDE.items.filter(({ match }) => match.category === category)
  const inside = GUIDE.items.filter((item) => {
    if (sold.includes(item) || item.match.ingredient === 'never') return false
    if (item.match.ingredient === 'notProtein' && category === 'protein') return false
    return ingredients.some((line) => says(item, line.name) || isAbout(item, line.nutrientCode))
  })
  return [...harmFirst(sold), ...harmFirst(inside)]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function says({ id }: GuideItem, words: string): boolean {
  return NAMES.get(id)?.test(searchKey(words)) === true
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isAbout({ match }: GuideItem, code: string | null): boolean {
  return match.nutrients.some((nutrient) => nutrient === code)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function harmFirst(items: GuideItem[]): GuideItem[] {
  const isHarmful = ({ cautions }: GuideItem): boolean => cautions.some(({ level }) => level === 'danger')
  return items.toSorted((a, b) => Number(isHarmful(b)) - Number(isHarmful(a)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Whole words, and not what a product says it leaves out ("caffeine free", "sans caféine", "0 mg caffeine").
function patternOf(names: string[]): RegExp {
  const escaped = names.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`))
  return new RegExp(
    `(?<!(?<![a-z0-9.,])(?:sans|no|without|zero|0 ?mg) )(?<![a-z0-9])(?:${escaped.join('|')})(?![a-z0-9])(?! free(?![a-z]))`,
  )
}
