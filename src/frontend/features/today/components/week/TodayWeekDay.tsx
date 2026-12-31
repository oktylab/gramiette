import type { ReactElement } from 'react'
import { UiBar } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { TODAY_WEEK_DAY_LOOKS } from '@/frontend/features/today/config/today'
import { TodayWeekDayText } from './TodayWeekDayText'
import type { TodayDayRing } from '@/frontend/features/today/hooks/useTodayEaten'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayWeekDayProps extends TodayDayRing {
  date: string
  i: number
  isShown: boolean
  isToday?: boolean
  onPick: (date: string) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayWeekDay({
  date,
  i,
  isShown,
  isToday = false,
  eaten,
  goal,
  onPick,
}: TodayWeekDayProps): ReactElement {
  const { t, fmt } = useApp()
  const time = isToday ? 'today' : 'past'
  const isFirstOfMonth = date.endsWith('-01')
  const name = isToday
    ? t('today.week.today')
    : fmt.date(date, isFirstOfMonth ? { month: 'short' } : { weekday: 'narrow' })
  const day = fmt.date(date, { day: 'numeric' })
  const whole = fmt.date(date, { weekday: 'long', day: 'numeric', month: 'long' })
  return (
    <button
      type="button"
      className={TODAY_WEEK_DAY_LOOKS[time]}
      style={{ '--i': i }}
      data-i={i}
      data-today={isToday || undefined}
      aria-current={isShown ? 'date' : undefined}
      aria-label={isToday ? `${name} ${day}, ${whole}` : whole}
      onClick={() => onPick(date)}
    >
      <TodayWeekDayText name={name} day={day} time={time} />
      <UiBar isThin as={<div className="mt-4 w-1/2" />} value={eaten} max={goal} />
    </button>
  )
}
