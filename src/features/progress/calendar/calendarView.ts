import { addDays } from '@/domain/days'
import { DAYS_AHEAD } from '@/page/format/days'
import { addMonths, monthStart } from './months'

const DATE = /^\d{4}-\d{2}-\d{2}$/

export interface CalendarView {
  kind: 'month' | 'year'
  /** a day in the month or year that is shown */
  at: string
  from: string
  to: string
  /** the day whose card is open, when it was tapped and lies in view */
  picked: string | null
}

type Query = Pick<URLSearchParams, 'get'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Where the calendar stands lives in the address, so Back from a day returns to it.
export function viewFrom(query: Query, today: string): CalendarView {
  const kind = query.get('view') === 'year' ? 'year' : 'month'
  const asked = query.get('d')
  const at = asked && DATE.test(asked) ? asked : today
  const year = at.slice(0, 4)
  const span =
    kind === 'year'
      ? { from: `${year}-01-01`, to: `${year}-12-31` }
      : { from: monthStart(at), to: addDays(addMonths(at, 1), -1) }
  const sel = query.get('sel')
  const isPicked = kind === 'month' && sel && sel >= span.from && sel <= span.to
  return { kind, at, ...span, picked: isPicked ? sel : null }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function addressOf(kind: CalendarView['kind'], at: string, picked?: string): string {
  return `/calendar?view=${kind}&d=${at}${picked ? `&sel=${picked}` : ''}`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The first day of the month or year before or after.
export function turned({ kind, at }: CalendarView, by: -1 | 1): string {
  return kind === 'year' ? `${Number(at.slice(0, 4)) + by}-01-01` : addMonths(at, by)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// As far ahead as food can be logged.
export function canTurnOn(view: CalendarView, today: string): boolean {
  return turned(view, 1) <= addDays(today, DAYS_AHEAD)
}
