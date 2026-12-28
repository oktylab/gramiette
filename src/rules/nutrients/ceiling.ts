import { isDriCode, type NutrientCode } from '@/domain/nutrients'
import type { LimitKind, LimitScope, NiacinForm, ReferenceSystem } from '@/domain/references'
import { referenceFor, stageOf, tableOf } from './reference'
import { type ByAge, DEFAULT_SYSTEM, type Table } from './referenceData'
import type { ReferencePerson } from './referencePerson'

export interface Ceiling {
  perDay: number
  /** the most at once; null = none is published for this person */
  atOnce: number | null
  scope: LimitScope
  kind: LimitKind | 'limit'
}

const GROWN_UP = 18

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The most a day for this person, in the unit of the nutrient. Null = no limit is set, which is not "safe at any dose".
// EFSA limits niacin by its form, and sets none in pregnancy or breastfeeding.
export function ceilingFor(
  code: NutrientCode,
  person: ReferencePerson,
  system: ReferenceSystem = DEFAULT_SYSTEM,
  form?: NiacinForm,
): Ceiling | null {
  const reference = referenceFor(code, person, system)
  if (!reference || !isDriCode(code)) return null
  const { table } = tableOf(code, system)
  if (reference.limit) {
    const atOnce = person.age >= GROWN_UP ? (table.singleDose?.adult ?? null) : null
    return { perDay: reference.value, atOnce, scope: 'total', kind: 'limit' }
  }
  const byForm = form && !stageOf(person.lifeStage) ? limitsOf(table, form) : undefined
  const perDay = byForm ? atAge(byForm, person.age) : reference.ul
  return perDay === null ? null : { perDay, atOnce: null, scope: reference.ulScope, kind: reference.ulKind }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function limitsOf(table: Table, form: NiacinForm): ByAge | undefined {
  return form === 'nicotinamide' ? table.ulNicotinamide : table.ulNicotinicAcid
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function atAge(limits: ByAge, age: number): number | null {
  const [, limit] = Object.entries(limits).findLast(([from]) => Number(from) <= age) ?? []
  return limit ?? null
}
