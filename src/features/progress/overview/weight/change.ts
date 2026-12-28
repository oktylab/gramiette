import { daysBetween } from '@/domain/days'

type Values = (number | null)[]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Between the first and the last known value. `dates` and `values` are in step.
export function change(dates: string[], values: Values): { by: number; days: number } | null {
  const known = dates.flatMap((date, i) => {
    const value = values[i]
    return typeof value === 'number' ? [{ date, value }] : []
  })
  const first = known[0]
  const last = known.at(-1)
  if (!first || !last || first === last) return null
  return { by: last.value - first.value, days: daysBetween(first.date, last.date) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How many of the known values lie within a share of the weight that is held.
export function within(values: Values, heldKg: number, share: number): { inside: number; of: number } {
  const known = values.filter((value) => value !== null)
  return { inside: known.filter((value) => Math.abs(value - heldKg) <= heldKg * share).length, of: known.length }
}
