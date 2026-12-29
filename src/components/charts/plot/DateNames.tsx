import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'
import { cap } from '@/page/format/cap'
import { dateTicks } from './dateTicks'
import type { Geometry } from './geometry'
import { namePlace } from './namePlace'
import { NAME, TO_FOOT, WRITTEN } from './DateNames.const'

interface DateNamesProps {
  dates: string[]
  g: Geometry
  /** of the whole chart, in px */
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
            y={height - g.font * TO_FOOT}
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
