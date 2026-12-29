import type { ReactElement } from 'react'
import { addDays, DAYS_A_WEEK, daysBetween, eachDate, monthOf } from '@/domain/days'
import { useApp } from '@/page/app/useApp'
import type { Ink } from './ink'
import { CELL, GAP, LONGEST, SQUARE, VIEW } from './MonthInk.const'

interface MonthInkProps {
  /** the first day of the month */
  first: string
  ink: (date: string) => Ink
  summary: (loggedDays: number) => string
  onMonth: (first: string) => void
}

export function MonthInk({ first, ink, summary, onMonth }: MonthInkProps): ReactElement {
  const { fmt } = useApp()
  const days = eachDate(first, addDays(first, LONGEST - 1)).filter((day) => monthOf(day) === monthOf(first))
  const before = daysBetween(fmt.weekOf(first), first)
  const steps = days.map(ink)
  const logged = steps.filter((step) => step > 0).length
  return (
    <button
      type="button"
      className="ygrid-m"
      onClick={() => onMonth(first)}
      aria-label={`${fmt.date(first, { month: 'long' })}, ${summary(logged)}`}
    >
      <span>{fmt.date(first, { month: 'short' })}</span>
      <svg viewBox={VIEW} aria-hidden="true">
        {days.map((day, i) => (
          <rect
            key={day}
            x={((before + i) % DAYS_A_WEEK) * CELL + GAP}
            y={Math.floor((before + i) / DAYS_A_WEEK) * CELL + GAP}
            width={SQUARE}
            height={SQUARE}
            rx={2}
            className={`ink-${steps[i]}`}
          />
        ))}
      </svg>
    </button>
  )
}
