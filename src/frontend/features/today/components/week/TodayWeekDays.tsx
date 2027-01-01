import type { ReactElement } from 'react'
import { addDays, eachDate } from '@/shared/utils/days'
import { TODAY_WEEK, TODAY_WEEK_DAY_LOOKS } from '@/frontend/features/today/config/today'
import { useTodayEaten } from '@/frontend/features/today/hooks/useTodayEaten'
import { TodayFutureDay } from './TodayFutureDay'
import { TodayWeekDay } from './TodayWeekDay'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayWeekDaysProps {
  from: string
  i: number
  date: string
  today: string
  isWaiting: boolean
  onPick: (date: string) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayWeekDays({ from, i, date, today, isWaiting, onPick }: TodayWeekDaysProps): ReactElement {
  const eatenOf = useTodayEaten(from)
  const days = eachDate(from, addDays(from, 6)).filter((day) => day <= addDays(today, TODAY_WEEK.toCome))
  return (
    <>
      {days.map((day, nth) => {
        if (day === today) return <i key={day} className={TODAY_WEEK_DAY_LOOKS.gap} style={{ '--i': i + nth }} />
        if (day > today) return <TodayFutureDay key={day} date={day} i={i + nth} isWaiting={isWaiting} />
        return (
          <TodayWeekDay
            key={day}
            date={day}
            i={i + nth}
            isShown={day === date}
            isWaiting={isWaiting}
            {...eatenOf(day)}
            onPick={onPick}
          />
        )
      })}
    </>
  )
}
