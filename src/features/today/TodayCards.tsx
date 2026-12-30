import { type ReactElement, useRef } from 'react'
import { Waits } from '@/components/ui'
import { useWide } from '@/page/app/useWide'
import { goToDay } from './goToDay'
import type { Open } from './opened'
import { StatusLine } from './overview/StatusLine'
import { DayPages } from './pager/DayPages'
import { useDayPages } from './pager/useDayPages'
import { MAIN, OVERVIEW, SIDE } from './TodayCards.const'
import { WeekStrip } from './week/WeekStrip'

interface TodayCardsProps {
  date: string
  /** the day in the address, which `date` becomes once everything of it has come */
  chosen: string
  today: string
  onOpen: Open
}

// The line of days stays while the cards over and under it move.
export function TodayCards({ date, chosen, today, onOpen }: TodayCardsProps): ReactElement {
  const box = useRef<HTMLDivElement>(null)
  const { pages, onRoll } = useDayPages(box, date, today)
  const isWide = useWide()
  const shared = { pages, onOpen }
  return (
    <div ref={box} className="today">
      <div>
        <Waits name="today.status">
          <StatusLine today={today} />
        </Waits>
        <DayPages {...shared} ids={OVERVIEW} />
        <Waits name="today.week" isLive>
          <WeekStrip date={chosen} today={today} onPick={goToDay} onRoll={onRoll} />
        </Waits>
        <DayPages {...shared} ids={isWide ? MAIN : [...MAIN, ...SIDE]} />
      </div>
      {isWide && (
        <div>
          <DayPages {...shared} ids={SIDE} />
        </div>
      )}
    </div>
  )
}
