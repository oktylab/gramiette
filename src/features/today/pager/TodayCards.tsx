import { type ReactElement, type RefObject, startTransition, useEffect, useRef, useState } from 'react'
import { Waits } from '@/components/ui'
import { addDays } from '@/domain/days'
import type { Open } from '@/features/today/day/opened'
import { goToDay } from '@/features/today/day/shownDay'
import { StatusLine } from '@/features/today/overview/StatusLine'
import { WeekStrip } from '@/features/today/week/WeekStrip'
import { useWide } from '@/page/app/useWide'
import { useSwipeNav } from '@/page/gestures/useSwipeNav'
import type { TodayCard } from './DayCards'
import { DayPages as DayPages2 } from './DayPages'
import { type DayPage, pagesOf, type Shown } from './pagesOf'

const OVERVIEW: TodayCard[] = ['overview']

const MAIN: TodayCard[] = ['meals']

const SIDE: TodayCard[] = ['facts', 'note']

interface TodayCardsProps {
  date: string
  chosen: string
  today: string
  onOpen: Open
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
        <DayPages2 {...shared} ids={OVERVIEW} />
        <Waits name="today.week" isLive>
          <WeekStrip date={chosen} today={today} onPick={goToDay} onRoll={onRoll} />
        </Waits>
        <DayPages2 {...shared} ids={isWide ? MAIN : [...MAIN, ...SIDE]} />
      </div>
      {isWide && (
        <div>
          <DayPages2 {...shared} ids={SIDE} />
        </div>
      )}
    </div>
  )
}

interface DayPages {
  pages: DayPage[]
  onRoll: (by: number) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useDayPages(box: RefObject<HTMLElement | null>, date: string, today: string): DayPages {
  const [shown, setShown] = useState<Shown>({ here: date, leaving: null })
  if (shown.here !== date) setShown({ here: date, leaving: shown.here })
  const [besideOf, setBesideOf] = useState<string | null>(null)
  useEffect(() => startTransition(() => setBesideOf(date)), [date])
  const onRoll = useSwipeNav(box, {
    onPrev: () => goToDay(addDays(date, -1)),
    onNext: () => goToDay(addDays(date, 1)),
    canNext: date < today,
    beside: {
      shown: date,
      onRest: () => startTransition(() => setShown((now) => (now.leaving ? { ...now, leaving: null } : now))),
    },
  })
  return { pages: pagesOf(shown, besideOf === shown.here, today), onRoll }
}
