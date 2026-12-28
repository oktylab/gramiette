import type { ReactElement } from 'react'
import { Bar } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

interface Props {
  date: string
  isShown: boolean
  isTooFar: boolean
  /** kcal */
  eaten: number
  goal: number
  onPick: (date: string) => void
}

export function WeekDay({ date, isShown, isTooFar, eaten, goal, onPick }: Props): ReactElement {
  const { fmt } = useApp()
  return (
    <button
      type="button"
      className="week-d"
      aria-current={isShown ? 'date' : undefined}
      aria-label={fmt.date(date, { weekday: 'long', day: 'numeric', month: 'long' })}
      disabled={isTooFar}
      onClick={() => onPick(date)}
    >
      <span>{fmt.date(date, { weekday: 'narrow' })}</span>
      <b className="num">{fmt.date(date, { day: 'numeric' })}</b>
      <Bar size="thin" value={eaten} max={goal} />
    </button>
  )
}
