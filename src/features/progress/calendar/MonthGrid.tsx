'use client'
import type { ReactElement } from 'react'
import { addDays } from '@/domain/days'
import { useApp } from '@/page/app/useApp'
import { dayName } from '@/page/format/dayName'
import { DAYS_AHEAD, localISO } from '@/page/format/days'
import type { MeasureOn } from './measures'
import { MonthDay } from './MonthDay'
import { monthCells } from './months'

interface MonthGridProps {
  /** any day of it */
  month: string
  /** what colours the bars */
  color: string
  measure: MeasureOn
  selected: string | null
  onSelect: (date: string) => void
}

export function MonthGrid({ month, color, measure, selected, onSelect }: MonthGridProps): ReactElement {
  const { fmt } = useApp()
  const today = localISO()
  const last = addDays(today, DAYS_AHEAD)
  return (
    <div className="card month">
      <div className="month-r" aria-hidden="true">
        {fmt.weekdays.map((weekday) => (
          <span key={weekday} className="month-w">
            {dayName(fmt, weekday, 'narrow')}
          </span>
        ))}
      </div>
      <div className="month-r">
        {monthCells(month, fmt.weekOf).map((date, i) =>
          date ? (
            <MonthDay
              key={date}
              date={date}
              measured={measure(date)}
              color={color}
              isToday={date === today}
              isSelected={date === selected}
              isDisabled={date > last}
              onSelect={() => onSelect(date)}
            />
          ) : (
            <span key={i} />
          ),
        )}
      </div>
    </div>
  )
}
