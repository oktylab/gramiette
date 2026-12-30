import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'
import { cap } from '@/page/format/cap'
import { dateTicks, namePlace } from './dateTicks'
import type { Geometry } from './geometry'

const NAME = 5

const DATES_TO_FOOT = 0.3

const WRITTEN = { day: { day: 'numeric', month: 'short' }, month: { month: 'short' } } as const

interface DateNamesProps {
  dates: string[]
  g: Geometry
  height: number
}

export function DateNames({ dates, g, height }: DateNamesProps): ReactElement {
  const { fmt } = useApp()
  const room = Math.floor((g.right - g.left) / (g.font * NAME))
  return (
    <>
      {dateTicks(dates, room).map(({ i, kind }) => {
        const name = cap(fmt.date(dates[i] ?? '', WRITTEN[kind]))
        return (
          <text
            key={i}
            {...namePlace(name, i, dates.length, g)}
            y={height - g.font * DATES_TO_FOOT}
            fontSize={g.font}
            className="plot-t"
          >
            {name}
          </text>
        )
      })}
    </>
  )
}
