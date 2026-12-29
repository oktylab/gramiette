'use client'
import { type ReactElement, useRef, useState } from 'react'
import { Skeleton } from '@/components/ui'
import { addDays } from '@/domain/days'
import { useSwipeNav } from '@/page/gestures/useSwipeNav'
import { Overview } from './Overview'
import { type ShownDay, useDay } from '@/features/today/data/useDay'

interface SwipedDaysProps {
  date: string
  today: string
  shown: ShownDay
  onGo: (date: string) => void
  onOpen: () => void
}

// The days beside this one come once it is there, so that a swipe finds them drawn.
export function SwipedDays({ date, today, shown, onGo, onOpen }: SwipedDaysProps): ReactElement {
  const box = useRef<HTMLDivElement>(null)
  const [isHeld, setHeld] = useState(false)
  const { day, goals, error } = shown
  const before = addDays(date, -1)
  const after = addDays(date, 1)
  const hasAfter = after <= today
  const beside = [
    { side: 'prev', date: before, ...useDay(day ? before : null) },
    { side: 'next', date: after, ...useDay(day && hasAfter ? after : null) },
  ]
  useSwipeNav(box, {
    onPrev: () => onGo(before),
    onNext: () => onGo(after),
    canNext: hasAfter,
    beside: { shown: date, onHold: () => setHeld(true) },
  })
  return (
    <div ref={box} className="day-card">
      {day && goals && <Overview eaten={day.totals} targets={goals.current} delta={goals.delta} onOpen={onOpen} />}
      {!(day && goals) && !error && <Skeleton height={243} />}
      {isHeld &&
        beside.map(
          (near) =>
            near.day &&
            near.goals && (
              <div key={near.side} className={`beside ${near.side}`} aria-hidden="true" inert>
                <Overview
                  eaten={near.day.totals}
                  targets={near.goals.current}
                  delta={near.goals.delta}
                  onOpen={onOpen}
                />
              </div>
            ),
        )}
    </div>
  )
}
