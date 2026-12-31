import { YOU_MEAL_DAY } from '@/frontend/features/you/config/youMeals'
import type { ReactElement } from 'react'
import { clockOf } from '@/shared/utils/clock'
import { DAY_MINUTES } from '@/shared/config/system/units'
import { useApp } from '@/frontend/hooks/app/useApp'
import { YOU_DAY_LINE_LOOKS } from '@/frontend/features/you/config/youMealLooks'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouDayRulerProps {
  from: number
  borders: number[]
  held: number | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouDayRuler({ from, borders, held }: YouDayRulerProps): ReactElement {
  const { fmt } = useApp()
  const { lineMin, numberMin, numberRoomPx, pxPerMinute, bulge, bulgeReachPx } = YOU_MEAL_DAY
  const now = new Date()
  const minute = now.getHours() * 60 + now.getMinutes()
  const today = from + ((minute - from + DAY_MINUTES) % DAY_MINUTES)
  const first = Math.ceil(from / lineMin) * lineMin
  const lines = Array.from({ length: DAY_MINUTES / lineMin + 1 }, (_, i) => first + i * lineMin).filter(
    (at) => at <= from + DAY_MINUTES,
  )
  const topOf = (at: number): number => (at - from) * pxPerMinute
  const hasRoom = (at: number): boolean => borders.every((border) => Math.abs(border - at) * pxPerMinute > numberRoomPx)
  function lineOf(at: number): keyof typeof YOU_DAY_LINE_LOOKS {
    if (at % numberMin === 0) return 'numbered'
    return at % 60 === 0 ? 'hour' : 'between'
  }
  function growth(at: number): number {
    if (held === null) return 1
    const away = ((at - held) * pxPerMinute) / bulgeReachPx
    return 1 + bulge * Math.exp(-away * away)
  }
  return (
    <div aria-hidden="true">
      {lines.map((at) => (
        <i
          key={at}
          className={uiLooks(
            'pointer-events-none absolute inset-e-[calc(100%-var(--times)+6px)] -mt-0.75 h-1.5 origin-right rounded-pill bg-label-3 move-lens',
            YOU_DAY_LINE_LOOKS[lineOf(at)],
          )}
          style={{ top: topOf(at), transform: `scaleX(${growth(at)})` }}
        />
      ))}
      {lines
        .filter((at) => at % numberMin === 0 && hasRoom(at))
        .map((at) => (
          <span
            key={at}
            className="pointer-events-none absolute inset-s-0 -mt-10 text-[min(0.875rem,23px)]/20 whitespace-nowrap text-label-3 tabular-nums"
            style={{ top: topOf(at) }}
          >
            {fmt.clock(clockOf(at))}
          </span>
        ))}
      <b
        className="pointer-events-none absolute inset-s-[calc(var(--times)-5px)] z-2 -mt-5 size-10 rounded-circle bg-accent-line ring-3 ring-page"
        style={{ top: topOf(today) }}
      />
    </div>
  )
}
