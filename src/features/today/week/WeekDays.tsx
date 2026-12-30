import type { ReactElement } from 'react'
import { addDays, DAYS_A_WEEK, eachDate } from '@/domain/days'
import { DayToCome } from './DayToCome'
import { DAYS_TO_COME } from './shownDays'
import { useEatenOf } from './useEatenOf'
import { WeekDay } from './WeekDay'

interface WeekDaysProps {
  from: string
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
        if (day === today) return <i key={day} className="week-gap" style={{ '--i': i + nth }} />
        if (day > today) return <DayToCome key={day} date={day} i={i + nth} />
        return <WeekDay key={day} date={day} i={i + nth} isShown={day === date} {...eatenOf(day)} onPick={onPick} />
      })}
    </>
  )
}
