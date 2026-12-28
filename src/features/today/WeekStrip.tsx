'use client'
import { type ReactElement, useRef } from 'react'
import { rings } from '@/contracts/rings'
import { addDays } from '@/domain/days'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { useSwipeNav } from '@/page/gestures/useSwipeNav'
import { lastDay } from './shownDay'
import { WeekDay } from './WeekDay'

interface Props {
  date: string
  today: string
  onPick: (date: string) => void
}

export function WeekStrip({ date, today, onPick }: Props): ReactElement {
  const { fmt } = useApp()
  const strip = useRef<HTMLDivElement>(null)
  const from = fmt.weekOf(date)
  const week = Array.from({ length: 7 }, (_, i) => addDays(from, i))
  const last = lastDay(today)
  const later = addDays(date, 7)
  const days = useAnswer(rings.list, { query: { from, to: addDays(from, 6) } }).data?.days ?? []
  useSwipeNav(strip, {
    onPrev: () => onPick(addDays(date, -7)),
    onNext: () => onPick(later > last ? last : later),
    canNext: date < last,
  })
  // Without a target the fullest day of the week is the measure.
  const most = Math.max(1, ...days.map(({ values }) => values.energy ?? 0))
  return (
    <div className="week" ref={strip}>
      {week.map((day) => {
        const ring = days.find((other) => other.date === day)
        return (
          <WeekDay
            key={day}
            date={day}
            isShown={day === date}
            isTooFar={day > last}
            eaten={ring?.values.energy ?? 0}
            goal={ring?.targets.energy ?? most}
            onPick={onPick}
          />
        )
      })}
    </div>
  )
}
