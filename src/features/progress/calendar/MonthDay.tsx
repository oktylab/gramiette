'use client'
import type { ReactElement } from 'react'
import { Bar } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { Measured } from './metric/measures'

interface MonthDayProps {
  date: string
  measured: Measured
  color: string
  isToday: boolean
  isSelected: boolean
  isDisabled: boolean
  onSelect: () => void
}

// The number of the day over a thin bar, filled as far as the target was. Blank where nothing was logged.
export function MonthDay({
  date,
  measured,
  color,
  isToday,
  isSelected,
  isDisabled,
  onSelect,
}: MonthDayProps): ReactElement {
  const { t, fmt } = useApp()
  const { goal, isKnown } = measured
  const value = isKnown ? measured.value : undefined
  const state = (): string => {
    if (!isKnown) return t('progress.cal.nothing')
    return value !== undefined && goal ? `${Math.round((value / goal) * 100)} %` : ''
  }
  const name = [fmt.date(date, { weekday: 'long', day: 'numeric', month: 'long' }), state()].filter(Boolean).join(', ')
  return (
    <button
      type="button"
      className="month-d"
      aria-current={isToday ? 'date' : undefined}
      aria-pressed={isSelected}
      aria-label={name}
      disabled={isDisabled}
      onClick={onSelect}
    >
      <span className="num">{Number(date.slice(8))}</span>
      {value === undefined ? <i /> : <Bar size="thin" value={value} max={goal ?? value} color={color} />}
    </button>
  )
}
