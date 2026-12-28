import { sum } from '@/domain/numbers'
import type { NutrientFlags, NutrientMap } from '@/domain/nutrients'
import type { RingMetric } from '@/domain/rings'
import type { MacroTargets } from '@/domain/targets'
import { waterMl } from '@/rules/meals/water'
import { sumNutrients } from '@/rules/nutrients/sumNutrients'
import { dueOn } from '@/rules/supplements/dueOn'
import { planOn, type PlanWithPast } from '@/rules/supplements/planOn'

type Drink = Parameters<typeof waterMl>[0]

export interface RingFacts {
  entries: (Drink & { flags: NutrientFlags })[]
  doses: { supplementId: string | null; countsTowardTotals: boolean; nutrients: NutrientMap }[]
  stack: Planned[]
  targets: MacroTargets | null
}

export interface Planned extends PlanWithPast {
  supplementId: string
  /** the day it joined the plan */
  since: string
}

export interface RingDay {
  date: string
  logged: boolean
  values: Partial<Record<RingMetric, number>>
  targets: Partial<Record<RingMetric, number>>
  partial: RingMetric[]
}

const NUTRIENTS = ['energy', 'protein', 'carbohydrate', 'fat', 'fibre'] as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ringDay(date: string, { entries, doses, stack, targets }: RingFacts): RingDay {
  const food = sumNutrients(entries)
  const counted = doses.filter(({ countsTowardTotals }) => countsTowardTotals)
  const day: RingDay = { date, logged: entries.length > 0, values: {}, targets: {}, partial: [] }
  for (const code of NUTRIENTS) {
    const eaten = food.totals[code]
    // a label that does not mention a nutrient says nothing about it, so it never makes a total of the food the least
    const taken = counted.map(({ nutrients }) => nutrients[code]).filter((value) => value !== undefined)
    if (eaten !== undefined || taken.length) day.values[code] = (eaten ?? 0) + sum(taken)
    if (food.flags[code] === 'partial') day.partial.push(code)
    if (targets?.[code] !== undefined) day.targets[code] = targets[code]
  }
  const water = sum(entries.map(waterMl))
  if (water > 0) day.values.water = Math.round(water)
  if (targets?.water !== undefined) day.targets.water = targets.water
  const { due, taken } = dosesOn(date, stack, doses)
  if (due) {
    day.targets.supplements = due
    day.values.supplements = taken
  }
  return day
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One intake is one dose. Doses are due from the day the supplement joined the plan.
function dosesOn(date: string, stack: Planned[], doses: RingFacts['doses']): { due: number; taken: number } {
  let due = 0
  let taken = 0
  for (const { supplementId, since, ...plan } of stack) {
    const { active, schedule } = planOn(plan, date)
    if (!active || !schedule || since > date || !dueOn(schedule, date)) continue
    const times = schedule.times.length
    due += times
    taken += Math.min(times, doses.filter((dose) => dose.supplementId === supplementId).length)
  }
  return { due, taken }
}
