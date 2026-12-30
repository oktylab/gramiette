'use client'
import { type ReactElement, useRef, useState } from 'react'
import { addDays, DAYS_A_WEEK, daysBetween } from '@/domain/days'
import { useApp } from '@/page/app/useApp'
import { SEEN } from './DayLine.const'
import { useDayLine } from './useDayLine'
import { useEatenOf } from './useEatenOf'
import { useFirstWeeks } from './useFirstWeeks'
import { WeekDay } from './WeekDay'
import { WeekDays } from './WeekDays'
import { BESIDE, DAYS_BACK, DAYS_TO_COME } from './WeekStrip.const'

interface WeekStripProps {
  date: string
  today: string
  onPick: (date: string) => void
  /** a finger rolls the line, and it is so many days from `date` */
  onRoll: (by: number) => void
}

// All days as one line. The one in the middle is the one that is shown. It ends with today: the days after it are only
// seen.
export function WeekStrip({ date, today, onPick, onRoll }: WeekStripProps): ReactElement {
  const { fmt } = useApp()
  const box = useRef<HTMLDivElement>(null)
  const oldest = addDays(today, -DAYS_BACK)
  const first = fmt.weekOf(date < oldest ? date : oldest)
  const shown = daysBetween(first, date)
  const todayAt = daysBetween(first, today)
  const count = todayAt + 1 + DAYS_TO_COME
  const weekOfShown = Math.floor(shown / DAYS_A_WEEK)
  const [middle, setMiddle] = useState(weekOfShown)
  useDayLine(box, first, shown, {
    last: todayAt,
    onRest: (i) => onPick(addDays(first, i)),
    onRoll,
    onPass: (i) => setMiddle(Math.floor(i / DAYS_A_WEEK)),
  })
  const eatenOf = useEatenOf(fmt.weekOf(today))
  useFirstWeeks(fmt.weekOf(date))
  // around the chosen day too: the line can only roll to days that are drawn
  const near = [middle, weekOfShown].flatMap((week) => BESIDE.map((by) => week + by))
  const weeks = [...new Set(near)].filter((week) => week >= 0 && week * DAYS_A_WEEK < count)
  return (
    <div className="week">
      <div ref={box} className="week-line" data-noswipe>
        <div className="week-all" style={{ '--n': (SEEN - 1) / 2 + count, '--today': todayAt, '--shown': shown }}>
          <WeekDay isToday date={today} i={todayAt} isShown={today === date} {...eatenOf(today)} onPick={onPick} />
          {weeks.map((week) => {
            const i = week * DAYS_A_WEEK
            return <WeekDays key={week} from={addDays(first, i)} i={i} date={date} today={today} onPick={onPick} />
          })}
        </div>
      </div>
    </div>
  )
}
