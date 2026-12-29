import type { ReactElement } from 'react'
import { addDays, DAYS_A_WEEK, eachDate } from '@/domain/days'
import { useEatenOf } from './useEatenOf'
import { WeekDay } from './WeekDay'

interface WeekDaysProps {
  /** the first day of the week */
  from: string
  /** the place of that day in the line */
  i: number
  date: string
  today: string
  /** the last day there is */
  last: string
  onPick: (date: string) => void
}

export function WeekDays({ from, i, date, today, last, onPick }: WeekDaysProps): ReactElement {
  const eatenOf = useEatenOf(from)
  const end = addDays(from, DAYS_A_WEEK - 1)
  return (
    <>
      {eachDate(from, end < last ? end : last).map((day, nth) =>
        // today stands in the line by itself, and only its place is kept here
        day === today ? (
          <i key={day} className="week-gap" style={{ '--i': i + nth }} />
        ) : (
          <WeekDay key={day} date={day} i={i + nth} isShown={day === date} {...eatenOf(day)} onPick={onPick} />
        ),
      )}
    </>
  )
}
