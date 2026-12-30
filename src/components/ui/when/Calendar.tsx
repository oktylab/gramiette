'use client'
import { type ReactElement, useRef, useState } from 'react'
import { Ruler } from '@/components/ui/amount/Ruler'
import { clamp } from '@/domain/numbers'
import { useApp } from '@/page/app/useApp'
import { cap } from '@/page/format/cap'
import { localISO } from '@/page/format/days'
import { useSwipeNav } from '@/page/gestures/useSwipeNav'
import { CalendarHead } from './CalendarHead'
import type { Limits } from './limits'
import { MonthDays } from './MonthDays'

const YEARS = 10

const YEAR = 12

const FAR = YEARS * YEAR

export interface CalendarProps extends Limits {
  from: string
  to: string
  onTake: (date: string) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function Calendar({ from, to, min, max, onTake }: CalendarProps): ReactElement {
  const { fmt } = useApp()
  const box = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState(() => countOf(to || min || localISO()))
  const [first] = useState(min ? countOf(min) : Math.min(at, countOf(localISO())) - FAR)
  const [last] = useState(max ? countOf(max) : Math.max(at, countOf(localISO())) + FAR)
  const month = monthOf(at)
  const canTurn = (by: number): boolean => at + by >= first && at + by <= last
  const turn = (by: number): void => setAt(clamp(at + by, first, last))
  useSwipeNav(box, { onPrev: () => turn(-1), onNext: () => turn(1), canPrev: canTurn(-1), canNext: canTurn(1) })

  return (
    <div className="when">
      <CalendarHead name={cap(fmt.date(month, { month: 'long', year: 'numeric' }))} canTurn={canTurn} onTurn={turn} />
      <div ref={box} data-noswipe>
        <MonthDays {...{ month, from, to, min, max, onTake }} />
      </div>
      {last > first && (
        <Ruler
          value={at}
          min={first}
          max={last}
          step={1}
          ten={YEAR}
          show={(count) => String(Math.floor(count / YEAR))}
          onChange={setAt}
        />
      )}
    </div>
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function countOf(date: string): number {
  const [year, month] = date.split('-').map(Number)
  return (year ?? 0) * YEAR + (month ?? 1) - 1
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function monthOf(count: number): string {
  const month = String((count % YEAR) + 1).padStart(2, '0')
  return `${Math.floor(count / YEAR)}-${month}-01`
}
