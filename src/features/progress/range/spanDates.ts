import type { Fmt } from '@/page/format/format'
import type { Span } from './range'

// Its first and last day, with the years when there are two.
export function spanDates({ from, to }: Span, fmt: Fmt): [from: string, to: string] {
  const isOneYear = from.slice(0, 4) === to.slice(0, 4)
  const day = (date: string): string =>
    fmt.date(date, { day: 'numeric', month: 'short', ...(isOneYear ? {} : { year: 'numeric' }) })
  return [day(from), day(to)]
}
