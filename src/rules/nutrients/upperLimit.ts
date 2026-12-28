import { addDays, daysBetween } from '@/domain/days'
import { sum } from '@/domain/numbers'
import type { NutrientCode } from '@/domain/nutrients'
import { NIACIN_FORMS } from '@/domain/references'
import type { DoseAmount } from './amounts'
import { ceilingFor } from './ceiling'
import { niacinOf, towardsLimit } from './forms'
import type { OwnReference, Standard } from './ownReference'
import { JUDGING } from './referenceData'

export interface UpperLimit {
  /** the most a day; null = none is set */
  perDay: number | null
  /** the part of a dose that counts towards it */
  counted: (dose: DoseAmount) => number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One, and of niacin one for each form the labels name, because EFSA limits them apart.
export function upperLimits(
  code: NutrientCode,
  { table, reference }: OwnReference,
  { person, system }: Standard,
  doses: DoseAmount[],
): UpperLimit[] {
  const forms = code === 'vitamin_b3' && table.ul === null ? NIACIN_FORMS : []
  const byForm = forms.flatMap((form) => {
    const perDay = ceilingFor(code, person, system, form)?.perDay ?? null
    const counted: UpperLimit['counted'] = ({ label, stated }) => niacinOf(label, stated)[form]
    return perDay !== null && doses.some((dose) => counted(dose) > 0) ? [{ perDay, counted }] : []
  })
  if (byForm.length) return byForm
  return [
    {
      perDay: reference.ul,
      counted: ({ label, stated }) => towardsLimit(label, code, stated, reference.ulScope),
    },
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What the supplements of the last weeks bring a day, from the first of them on.
export function supplementsADay({ counted }: UpperLimit, doses: DoseAmount[], to: string): number {
  const recent = doses.filter(({ date }) => date >= addDays(to, 1 - JUDGING.lookbackLeast))
  const first = recent.map(({ date }) => date).sort()[0]
  return first ? sum(recent.map(counted)) / (daysBetween(first, to) + 1) : 0
}
