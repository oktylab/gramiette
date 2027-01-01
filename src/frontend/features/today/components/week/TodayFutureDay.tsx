import type { ReactElement } from 'react'
import { TODAY_WEEK_DAY_LOOKS } from '@/frontend/features/today/config/today'
import { TodayWeekDayText } from './TodayWeekDayText'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayFutureDayProps {
  date: string
  i: number
  isWaiting: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayFutureDay({ date, i, isWaiting }: TodayFutureDayProps): ReactElement {
  const { fmt } = useApp()
  return (
    <div className={TODAY_WEEK_DAY_LOOKS.toCome} style={{ '--i': i }} aria-hidden="true">
      <TodayWeekDayText
        name={fmt.date(date, { weekday: 'narrow' })}
        day={fmt.date(date, { day: 'numeric' })}
        time="toCome"
        isWaiting={isWaiting}
      />
    </div>
  )
}
