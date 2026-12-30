import type { ReactElement } from 'react'
import { clockOf, DAY_MINUTES } from '@/domain/clock'
import { useApp } from '@/page/app/useApp'
import { lineOf, NUMBER, PER_MINUTE } from './pulled'

const LINE = 30

const ROOM = 26

const GROWS = 1.1

const REACH = 34

interface DayRulerProps {
  from: number
  borders: number[]
  held: number | null
}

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
