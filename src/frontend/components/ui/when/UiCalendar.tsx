import { type ReactElement, useRef, useState } from 'react'
import { clamp } from '@/shared/utils/numbers'
import { UiRuler } from '@/frontend/components/ui/amount/UiRuler'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useUiSwipeNav } from '@/frontend/hooks/ui/useUiSwipeNav'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { formatCap } from '@/frontend/utils/format/formatCap'
import type { UiLimits } from '@/frontend/utils/ui/uiDateLimits'
import { monthAt, monthCount } from '@/frontend/utils/ui/uiMonthCells'
import { UiCalendarHead } from './UiCalendarHead'
import { UiMonthDays } from './UiMonthDays'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiCalendarProps extends UiLimits {
  from: string
  to: string
  onTake: (date: string) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiCalendar({ from, to, min, max, onTake }: UiCalendarProps): ReactElement {
  const { fmt } = useApp()
  const box = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(() => {
    const today = clockCalendar.localISO()
    const now = monthCount(today)
    const start = monthCount(to || min || today)
    return {
      at: start,
      first: min ? monthCount(min) : Math.min(start, now) - 120,
      last: max ? monthCount(max) : Math.max(start, now) + 120,
    }
  })
  const { at, first, last } = shown
  const month = monthAt(at)
  const canTurn = (by: number): boolean => at + by >= first && at + by <= last
  const show = (next: number): void => setShown({ ...shown, at: next })
  const turn = (by: number): void => show(clamp(at + by, first, last))
  useUiSwipeNav(box, { onPrev: () => turn(-1), onNext: () => turn(1), canPrev: canTurn(-1), canNext: canTurn(1) })
  return (
    <div className="grid gap-12">
      <UiCalendarHead
        name={formatCap(fmt.date(month, { month: 'long', year: 'numeric' }))}
        canTurn={canTurn}
        onTurn={turn}
      />
      <div ref={box} data-noswipe>
        <UiMonthDays {...{ month, from, to, min, max, onTake }} />
      </div>
      {last > first && (
        <UiRuler
          value={at}
          min={first}
          max={last}
          step={1}
          ten={12}
          show={(count) => String(Math.floor(count / 12))}
          onChange={show}
        />
      )}
    </div>
  )
}
