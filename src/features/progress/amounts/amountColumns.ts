import { buckets, mean } from '@/components/charts'
import type { T } from '@/i18n'
import { leastSign } from '@/page/format/amountText'
import type { Fmt } from '@/page/format/makeFormat'
import { columnName } from './periodName'

export interface AmountDay {
  date: string
  value: number | null
  isLeast?: boolean
}

interface AmountColumn {
  first: string
  name: string
  value: number | null
  text: string | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function nutrientAmount(value: number, unit: string, fmt: Pick<Fmt, 'amount'>): string {
  return `${fmt.amount(value)} ${unit}`
}
