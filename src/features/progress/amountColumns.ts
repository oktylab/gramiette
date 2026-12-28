import { buckets, mean } from '@/components/charts'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/format'
import { leastSign } from '@/page/format/leastText'
import { columnName } from './dateWords'
import { nutrientAmount } from './nutrientAmount'

export interface AmountDay {
  date: string
  /** null: nothing is known of this day */
  value: number | null
  /** some food does not state it, so the day is a minimum */
  isLeast?: boolean
}

export interface AmountColumn {
  /** its first day */
  first: string
  name: string
  /** a day, on average */
  value: number | null
  text: string | null
}

export function amountColumns(days: AmountDay[], unit: string, t: T, fmt: Fmt): AmountColumn[] {
  const byDate = new Map(days.map((day) => [day.date, day]))
  const dates = days.map((day) => day.date)
  return buckets(dates, fmt.weekOf).map((group) => {
    const known = group.flatMap((date) => byDate.get(date) ?? [])
    const first = group[0] ?? ''
    const value = mean(known.map((day) => day.value))
    const amount = value === null ? null : nutrientAmount(value, unit, fmt)
    const isLeast = known.some((day) => day.isLeast)
    return {
      first,
      name: columnName(first, days.length, t, fmt),
      value,
      text: amount && isLeast ? leastSign(amount) : amount,
    }
  })
}
