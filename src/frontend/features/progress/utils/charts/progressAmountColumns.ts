import { buckets } from '@/frontend/features/progress/utils/charts/progressBuckets'
import { meanKnown } from '@/frontend/features/progress/utils/charts/progressValues'
import type { T } from '@/shared/i18n/language/translator'
import { leastSign } from '@/frontend/utils/format/formatAmountText'
import type { FormatFmt } from '@/frontend/utils/format/formatMakeFormat'
import { columnName } from '@/frontend/features/progress/utils/range/progressPeriodName'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ProgressAmountDay {
  date: string
  value: number | null
  isLeast?: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AmountColumn {
  first: string
  name: string
  value: number | null
  text: string | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function amountColumns(days: ProgressAmountDay[], unit: string, t: T, fmt: FormatFmt): AmountColumn[] {
  const byDate = new Map(days.map((day) => [day.date, day]))
  const dates = days.map((day) => day.date)
  return buckets(dates, fmt.weekOf).map((group) => {
    const known = group.flatMap((date) => byDate.get(date) ?? [])
    const first = group[0] ?? ''
    const value = meanKnown(known.map((day) => day.value))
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
export function nutrientAmount(value: number, unit: string, fmt: Pick<FormatFmt, 'amount'>): string {
  return `${fmt.amount(value)} ${unit}`
}
