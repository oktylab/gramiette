import type { ReactElement } from 'react'
import { MonthInk } from './MonthInk'
import type { Ink } from './ink'
import { MONTHS } from './YearGrid.const'

interface YearGridProps {
  year: number
  ink: (date: string) => Ink
  /** what a month says to a screen reader */
  summary: (loggedDays: number) => string
  onMonth: (first: string) => void
}

// Twelve small months in steps of ink: how close each day came, and nothing where nothing was logged.
export function YearGrid({ year, ...month }: YearGridProps): ReactElement {
  const firsts = Array.from({ length: MONTHS }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}-01`)
  return (
    <div className="ygrid">
      {firsts.map((first) => (
        <MonthInk key={first} first={first} {...month} />
      ))}
    </div>
  )
}
