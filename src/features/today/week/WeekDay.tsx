import type { ReactElement } from 'react'
import { Bar } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { Eaten } from './useEatenOf'

interface WeekDayProps extends Eaten {
  date: string
  /** its place in the line */
  i: number
  isShown: boolean
  isToday?: boolean
  onPick: (date: string) => void
}

export function WeekDay({ date, i, isShown, isToday = false, eaten, goal, onPick }: WeekDayProps): ReactElement {
  const { t, fmt } = useApp()
  const isFirstOfMonth = date.endsWith('-01')
  const name = isToday
    ? t('today.week.today')
    : fmt.date(date, isFirstOfMonth ? { month: 'short' } : { weekday: 'narrow' })
  return (
    <button
      type="button"
      className="week-d"
      style={{ '--i': i }}
      data-i={isToday ? i : undefined}
      data-today={isToday || undefined}
      aria-current={isShown ? 'date' : undefined}
      aria-label={fmt.date(date, { weekday: 'long', day: 'numeric', month: 'long' })}
      onClick={() => onPick(date)}
    >
      <span>{name}</span>
      <b className="num">{fmt.date(date, { day: 'numeric' })}</b>
      <Bar size="thin" value={eaten} max={goal} />
    </button>
  )
}
