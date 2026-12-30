import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'
import { clockOf, DAY_MINUTES } from '@/rules/days/clock'
import { GROWS, LINE, NUMBER, REACH, ROOM } from './DayRuler.const'
import { lineOf } from './lineOf'
import { PER_MINUTE } from './MealDay.const'

interface DayRulerProps {
  /** the minute it begins at; it ends a day later */
  from: number
  /** the minutes of the borders, whose times stand there already */
  borders: number[]
  /** the one a finger holds */
  held: number | null
}

// The hours of the day beside its meals.
export function DayRuler({ from, borders, held }: DayRulerProps): ReactElement {
  const { fmt } = useApp()
  const now = new Date()
  const minute = now.getHours() * 60 + now.getMinutes()
  const today = from + ((minute - from + DAY_MINUTES) % DAY_MINUTES)
  const first = Math.ceil(from / LINE) * LINE
  const lines = Array.from({ length: DAY_MINUTES / LINE + 1 }, (_, i) => first + i * LINE).filter(
    (at) => at <= from + DAY_MINUTES,
  )
  const topOf = (at: number): number => (at - from) * PER_MINUTE
  const hasRoom = (at: number): boolean => borders.every((border) => Math.abs(border - at) * PER_MINUTE > ROOM)
  function growth(at: number): number {
    if (held === null) return 1
    const away = ((at - held) * PER_MINUTE) / REACH
    return 1 + GROWS * Math.exp(-away * away)
  }
  return (
    <div className="mruler" aria-hidden="true">
      {lines.map((at) => (
        <i key={at} className={lineOf(at)} style={{ top: topOf(at), transform: `scaleX(${growth(at)})` }} />
      ))}
      {lines
        .filter((at) => at % NUMBER === 0 && hasRoom(at))
        .map((at) => (
          <span key={at} className="num" style={{ top: topOf(at) }}>
            {fmt.time(`2026-01-01T${clockOf(at)}:00`)}
          </span>
        ))}
      <b style={{ top: topOf(today) }} />
    </div>
  )
}
