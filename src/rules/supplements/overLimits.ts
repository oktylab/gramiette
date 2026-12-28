import { isNutrientCode, type NutrientCode, type NutrientMap } from '@/domain/nutrients'
import type { NiacinForm } from '@/domain/references'
import type { Ceiling } from '@/rules/nutrients/ceiling'
import { niacinOf, towardsLimit } from '@/rules/nutrients/forms'
import type { GuideProduct } from './guidesFor'

export interface Limit extends Pick<Ceiling, 'perDay' | 'atOnce' | 'scope'> {
  /** the limit is for this form of niacin only */
  niacin?: NiacinForm
}

// The most of a nutrient for one person: none when no limit is set, two for the forms of niacin.
export type LimitsOf = (code: NutrientCode) => Limit[]

export interface Dose {
  /** the product it is of: a product does not interact with itself */
  id: string | null
  name: string
  product: GuideProduct
  /** what it adds to the day */
  nutrients: NutrientMap
  /** in ms, null: some time that day */
  at: number | null
  /** false: planned, or left out of the totals of the day */
  counts: boolean
}

export interface OverLimit {
  kind: 'over_daily_limit' | 'over_single_dose'
  code: NutrientCode
  scope: Limit['scope']
  /** which form of niacin is over */
  niacin?: NiacinForm
  amount: number
  limit: number
}

// Below this share of the day's limit a dose is not worth a warning (our judgement).
const TRACE = 0.05
// A hair over is rounding.
const ROUNDING = 1.005

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Which limits one more dose goes past, given the other doses and the food of the day.
export function overLimits(dose: Dose, others: Dose[], food: NutrientMap, limitsOf: LimitsOf): OverLimit[] {
  return Object.keys(dose.nutrients)
    .filter(isNutrientCode)
    .flatMap((code) => limitsOf(code).flatMap((limit) => overLimit(code, limit, dose, { others, food })))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function overLimit(
  code: NutrientCode,
  limit: Limit,
  dose: Dose,
  { others, food }: { others: Dose[]; food: NutrientMap },
): OverLimit[] {
  const now = counted(dose, code, limit)
  // a trace is not what takes the day past a limit: the food did, and the day says so itself
  if (!now || now < limit.perDay * TRACE) return []
  const { scope, perDay, atOnce, niacin } = limit
  const before = others.reduce((sum, other) => sum + (other.counts ? counted(other, code, limit) : 0), 0)
  const day = now + before + (scope === 'total' ? (food[code] ?? 0) : 0)
  const what = { code, scope, ...(niacin && { niacin }) }
  const over: OverLimit[] = []
  if (atOnce !== null && now > atOnce * ROUNDING)
    over.push({ kind: 'over_single_dose', ...what, amount: now, limit: atOnce })
  if (day > perDay * ROUNDING) over.push({ kind: 'over_daily_limit', ...what, amount: day, limit: perDay })
  return over
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The part of a dose that counts towards the limit; a form the label does not name is not guessed.
function counted({ product, nutrients }: Dose, code: NutrientCode, limit: Limit): number {
  const amount = nutrients[code] ?? 0
  if (limit.niacin) return niacinOf(product.ingredients, amount)[limit.niacin]
  return towardsLimit(product.ingredients, code, amount, limit.scope)
}
