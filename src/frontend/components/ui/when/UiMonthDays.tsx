import type { ReactElement } from 'react'
import { UI_DAY_BAND_LOOKS, UI_DAY_LOOK, UI_DAY_TODAY_LOOK } from '@/frontend/config/ui/uiDayLooks'
import { useApp } from '@/frontend/hooks/app/useApp'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { dayName } from '@/frontend/services/clock/clockDays'
import { bandOf, isWithin, type UiLimits } from '@/frontend/utils/ui/uiDateLimits'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { monthCells } from '@/frontend/utils/ui/uiMonthCells'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiMonthDaysProps extends UiLimits {
  month: string
  from: string
  to: string
  onTake: (date: string) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiMonthDays({ month, from, to, min, max, onTake }: UiMonthDaysProps): ReactElement {
  const { fmt } = useApp()
  const today = clockCalendar.localISO()
  return (
    <div className="grid min-h-324 grid-cols-7 content-start gap-y-4">
      {fmt.weekdays.map((weekday) => (
        <span key={weekday} className="h-24 text-center text-14 text-label-2" aria-hidden="true">
          {dayName(fmt, weekday, 'narrow')}
        </span>
      ))}
      {monthCells(month, fmt.weekOf).map((date, i) => {
        const band = date ? bandOf(date, from, to) : undefined
        return date ? (
          <button
            key={date}
            type="button"
            className={uiLooks(UI_DAY_LOOK, date === today && UI_DAY_TODAY_LOOK, band && UI_DAY_BAND_LOOKS[band])}
            aria-label={fmt.date(date, { weekday: 'long', day: 'numeric', month: 'long' })}
            aria-pressed={date === from || date === to}
            aria-current={date === today ? 'date' : undefined}
            disabled={!isWithin(date, { min, max })}
            onClick={() => onTake(date)}
          >
            {Number(date.split('-').at(-1))}
          </button>
        ) : (
          <i key={i} />
        )
      })}
    </div>
  )
}
