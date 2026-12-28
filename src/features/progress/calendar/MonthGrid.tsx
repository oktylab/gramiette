'use client'
import type { ReactElement } from 'react'
import type { RingDay } from '@/contracts/rings'
import { addDays } from '@/domain/days'
import type { RingMetric } from '@/domain/rings'
import { useApp } from '@/page/app/useApp'
import { dayName } from '@/page/format/dayName'
import { DAYS_AHEAD, localISO } from '@/page/format/days'
import { MonthDay } from './MonthDay'
import { monthCells } from './months'

interface MonthGridProps {
  /** any day of it */
  month: string
  metric: RingMetric
  days: Map<string, RingDay>
  selected: string | null
  onSelect: (date: string) => void
}

export function MonthGrid({ month, metric, days, selected, onSelect }: MonthGridProps): ReactElement {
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
              day={days.get(date)}
              metric={metric}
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
