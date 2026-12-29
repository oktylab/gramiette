import { HOUR_MS } from '@/domain/days'
import { GUIDE, type GuideInteraction, type Side } from './guideData'
import { guidesFor } from './guidesFor'
import type { Dose } from './overLimits'

export interface Interaction {
  rule: GuideInteraction
  /** the other product */
  with: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What a dose does to another of the day, a planned one too.
export function interactionsOf(dose: Dose, others: Dose[]): Interaction[] {
  return GUIDE.interactions.flatMap((rule) => {
    const { a, b, withinHours } = rule
    const other = others.find(
      (one) =>
        (one.id === null || one.id !== dose.id) &&
        isNear(dose.at, one.at, withinHours) &&
        ((has(dose, a) && has(one, b)) || (has(dose, b) && has(one, a))),
    )
    return other ? [{ rule, with: other.name }] : []
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isNear(a: number | null, b: number | null, hours: number | null): boolean {
  return hours === null || a === null || b === null || Math.abs(a - b) <= hours * HOUR_MS
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function has({ product, nutrients }: Dose, side: Side): boolean {
  if ('guide' in side) return guidesFor(product).some(({ id }) => id === side.guide)
  return (nutrients[side.nutrient] ?? 0) >= side.min
}
