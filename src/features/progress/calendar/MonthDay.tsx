'use client'
import type { ReactElement } from 'react'
import { Bar } from '@/components/ui'
import type { RingDay } from '@/contracts/rings'
import type { RingMetric } from '@/domain/rings'
import { useApp } from '@/page/app/useApp'
import { hasData } from './metric/hasData'
import { metricColor } from './metric/metricColor'

interface MonthDayProps {
  date: string
  day: RingDay | undefined
  metric: RingMetric
  isToday: boolean
  isSelected: boolean
  isDisabled: boolean
  onSelect: () => void
}

// The number of the day over a thin bar, filled as far as the target was. Blank where nothing was logged.
export function MonthDay({
  date,
  day,
  metric,
  isToday,
  isSelected,
  isDisabled,
  onSelect,
}: MonthDayProps): ReactElement {
  const { t, fmt } = useApp()
  const value = hasData(day) ? day.values[metric] : undefined
  const goal = day?.targets[metric]
  const state = (): string => {
    if (!hasData(day)) return t('progress.cal.nothing')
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
      {value === undefined ? <i /> : <Bar size="thin" value={value} max={goal ?? value} color={metricColor(metric)} />}
    </button>
  )
}
