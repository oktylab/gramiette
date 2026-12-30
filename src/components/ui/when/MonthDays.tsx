import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'
import { dayName } from '@/page/format/dayName'
import { localISO } from '@/page/format/days'
import { monthCells } from '@/page/format/months'
import type { CalendarProps } from './Calendar'
import { bandOf } from './bandOf'
import { isWithin } from './limits'

// The days of one month. Those between the first and the last chosen one are one band.
export function MonthDays({ month, from, to, min, max, onTake }: CalendarProps & { month: string }): ReactElement {
  const { fmt } = useApp()
  const today = localISO()
  return (
    <div className="when-g days">
      {fmt.weekdays.map((weekday) => (
        <span key={weekday} aria-hidden="true">
          {dayName(fmt, weekday, 'narrow')}
        </span>
      ))}
      {monthCells(month, fmt.weekOf).map((date, i) =>
        date ? (
          <button
            key={date}
            type="button"
            className="num"
            aria-label={fmt.date(date, { weekday: 'long', day: 'numeric', month: 'long' })}
            aria-pressed={date === from || date === to}
            aria-current={date === today ? 'date' : undefined}
            data-band={bandOf(date, from, to)}
            disabled={!isWithin(date, { min, max })}
            onClick={() => onTake(date)}
          >
            {Number(date.split('-').at(-1))}
          </button>
        ) : (
          <i key={i} />
        ),
      )}
    </div>
  )
}
