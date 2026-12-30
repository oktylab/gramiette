import { LETTERS } from '@/config/letters'
import type { T } from '@/i18n'
import { tidyName } from '@/page/format/foodName'
import { nutrientsOf } from '@/features/library/nutrientsOf'
import type { DraftLine } from './recipeDraft'

const NAMED = 2

// What the dish could be called: by the two foods that most of its energy comes from. Empty while there is none.
export function suggestedName(lines: DraftLine[], t: T): string {
  const energyOf = ({ food, amount, unit }: DraftLine): number => nutrientsOf(food.basis, amount, unit)?.energy ?? 0
  const most = lines.toSorted((a, b) => energyOf(b) - energyOf(a)).slice(0, NAMED)
  // "Chicken breast, grilled" is chicken breast in the name of a dish
  const [first, second] = most.map(({ name }) => tidyName(name).split(',')[0]?.trim() ?? '')
  if (!first || !second || first === second) return first ?? ''
  return t('library.nameOfTwo', { a: first, b: second.charAt(0).toLowerCase() + second.slice(1) }).slice(
    0,
    LETTERS.recipeName,
  )
}
