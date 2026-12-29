import type { ReactElement } from 'react'
import { addDays, DAYS_A_WEEK, eachDate } from '@/domain/days'
import { DayToCome } from './DayToCome'
import { useEatenOf } from './useEatenOf'
import { WeekDay } from './WeekDay'
import { DAYS_TO_COME } from './WeekStrip.const'

interface WeekDaysProps {
  /** the first day of the week */
  from: string
  /** the place of that day in the line */
  i: number
  date: string
  today: string
  onPick: (date: string) => void
}

export function WeekDays({ from, i, date, today, onPick }: WeekDaysProps): ReactElement {
  const eatenOf = useEatenOf(from)
  const days = eachDate(from, addDays(from, DAYS_A_WEEK - 1)).filter((day) => day <= addDays(today, DAYS_TO_COME))
  return (
    <>
      {days.map((day, nth) => {
        // today stands in the line by itself, and only its place is kept here
        if (day === today) return <i key={day} className="week-gap" style={{ '--i': i + nth }} />
        if (day > today) return <DayToCome key={day} date={day} i={i + nth} />
        return <WeekDay key={day} date={day} i={i + nth} isShown={day === date} {...eatenOf(day)} onPick={onPick} />
      })}
    </>
  )
}
