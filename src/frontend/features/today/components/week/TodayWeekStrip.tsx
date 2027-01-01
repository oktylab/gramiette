import { type ReactElement, useRef, useState } from 'react'
import { addDays, daysBetween } from '@/shared/utils/days'
import { useApp } from '@/frontend/hooks/app/useApp'
import { TODAY_WEEK } from '@/frontend/features/today/config/today'
import { useTodayDayLine } from '@/frontend/features/today/hooks/useTodayDayLine'
import { useTodayEaten } from '@/frontend/features/today/hooks/useTodayEaten'
import { TodayWeekDay } from './TodayWeekDay'
import { TodayWeekDays } from './TodayWeekDays'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayWeekStripProps {
  date: string
  today: string
  isWaiting: boolean
  onPick: (date: string) => void
  onRoll: (by: number) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayWeekStrip({ date, today, isWaiting, onPick, onRoll }: TodayWeekStripProps): ReactElement {
  const { fmt } = useApp()
  const box = useRef<HTMLDivElement>(null)
  const oldest = addDays(today, -3650)
  const first = fmt.weekOf(date < oldest ? date : oldest)
  const shown = daysBetween(first, date)
  const todayAt = daysBetween(first, today)
  const count = todayAt + 1 + TODAY_WEEK.toCome
  const weekOfShown = Math.floor(shown / 7)
  const [middle, setMiddle] = useState(weekOfShown)
  useTodayDayLine(box, first, shown, {
    last: todayAt,
    onRest: (i) => onPick(addDays(first, i)),
    onRoll,
    onPass: (i) => setMiddle(Math.floor(i / 7)),
  })
  const eatenOf = useTodayEaten(fmt.weekOf(today))
  const near = [middle, weekOfShown].flatMap((week) => [-2, -1, 0, 1, 2].map((by) => week + by))
  const weeks = [...new Set(near)].filter((week) => week >= 0 && week * 7 < count)
  return (
    <div className="relative -mx-edge mb-16 before:absolute before:inset-y-0 before:left-[calc(50%-100%/14+1px)] before:w-[calc(100%/7-2px)] before:rounded-block before:bg-soft wide:mx-0">
      <div
        ref={box}
        className="@container relative no-scrollbar snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain"
        data-noswipe
      >
        <div
          className="relative flex w-[calc(var(--n)*var(--cell))] [--cell:calc(100cqw/7)] [--color-soft:var(--color-rim)] before:w-[calc((var(--today)+3)*var(--cell))] before:flex-none"
          style={{ '--n': TODAY_WEEK.half + count, '--today': todayAt }}
        >
          <TodayWeekDay
            isToday
            date={today}
            i={todayAt}
            isShown={today === date}
            isWaiting={isWaiting}
            {...eatenOf(today)}
            onPick={onPick}
          />
          {weeks.map((week) => {
            const i = week * 7
            const from = addDays(first, i)
            return <TodayWeekDays key={week} {...{ from, i, date, today, isWaiting, onPick }} />
          })}
        </div>
      </div>
    </div>
  )
}
