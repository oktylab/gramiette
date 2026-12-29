'use client'
import type { ReactElement } from 'react'
import { arrivalDay } from '@/components/goal/arrivalDay'
import type { Forecast } from '@/contracts/energy'
import { useApp } from '@/page/app/useApp'

interface AheadRowsProps {
  forecast: Forecast
  /** null: there is no weight to reach, so no day either */
  goalKg: number | null
  today: string
}

// Names the lines ahead, each with the day it reaches the goal.
export function AheadRows({ forecast, goalKg, today }: AheadRowsProps): ReactElement | null {
  const { t, fmt } = useApp()
  const { date, asNow } = forecast
  const row = (way: 'plan' | 'now', on: string | null): ReactElement => (
    <div className="ahead-row">
      <svg viewBox="0 0 22 4" aria-hidden="true">
        <path d="M1 2H21" className={`plot-line ahead ${way}`} />
      </svg>
      <dt>{t(`progress.ahead.${way}`)}</dt>
      {goalKg && <dd className="num">{on ? arrivalDay(on, today, fmt) : t('progress.ahead.never')}</dd>}
    </div>
  )
  if (!goalKg && !asNow) return null
  return (
    <dl className="mt-3 grid gap-1.5">
      {asNow && row('now', asNow.date)}
      {row('plan', date)}
    </dl>
  )
}
