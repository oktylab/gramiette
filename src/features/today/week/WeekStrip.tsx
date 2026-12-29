'use client'
import { type ReactElement, useRef, useState } from 'react'
import { addDays, DAYS_A_WEEK, daysBetween } from '@/domain/days'
import { useApp } from '@/page/app/useApp'
import { lastDay } from '@/features/today/shownDay'
import { SEEN } from './DayLine'
import { useDayLine } from './useDayLine'
import { useEatenOf } from './useEatenOf'
import { WeekDay } from './WeekDay'
import { WeekDays } from './WeekDays'

// How far back the line goes; a day before that makes it longer.
const DAYS_BACK = 3650
// Weeks that are drawn on each side of the middle one, for a finger that is quick.
const BESIDE = [-2, -1, 0, 1, 2]

interface Props {
  date: string
  today: string
  onPick: (date: string) => void
}

// All days as one line. The one in the middle is the one that is shown.
export function WeekStrip({ date, today, onPick }: Props): ReactElement {
  const { fmt } = useApp()
  const box = useRef<HTMLDivElement>(null)
  const oldest = addDays(today, -DAYS_BACK)
  const first = fmt.weekOf(date < oldest ? date : oldest)
  const last = lastDay(today)
  const count = daysBetween(first, last) + 1
  const shown = daysBetween(first, date)
  const todayAt = daysBetween(first, today)
  const weekOfShown = Math.floor(shown / DAYS_A_WEEK)
  const [middle, setMiddle] = useState(weekOfShown)
  useDayLine(box, first, shown, {
    onRest: (i) => onPick(addDays(first, i)),
    onPass: (i) => setMiddle(Math.floor(i / DAYS_A_WEEK)),
  })
  const eatenOf = useEatenOf(fmt.weekOf(today))
  // around the chosen day too: the line can only roll to days that are drawn
  const near = [middle, weekOfShown].flatMap((week) => BESIDE.map((by) => week + by))
  const weeks = [...new Set(near)].filter((week) => week >= 0 && week * DAYS_A_WEEK < count)
  return (
    <div className="week">
      <div ref={box} className="week-line">
        <div className="week-all" style={{ '--n': count + SEEN - 1, '--today': todayAt }}>
          <WeekDay isToday date={today} i={todayAt} isShown={today === date} {...eatenOf(today)} onPick={onPick} />
          {weeks.map((week) => {
            const i = week * DAYS_A_WEEK
            return (
              <WeekDays
                key={week}
                from={addDays(first, i)}
                i={i}
                date={date}
                today={today}
                last={last}
                onPick={onPick}
              />
            )
          })}
        </div>
      </div>
    </div>
  )
}
