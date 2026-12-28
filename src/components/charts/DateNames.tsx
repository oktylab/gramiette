import type { ReactNode } from 'react'
import { useApp } from '@/page/app/useApp'
import { cap } from '@/page/format/cap'
import { dateTicks } from './dateTicks'
import type { Geometry } from './geometry'
import { namePlace } from './namePlace'

interface Props {
  dates: string[]
  g: Geometry
  /** of the whole chart, in px */
  height: number
}

// Of the text size: the room a name needs with the gap to the next one, and from its foot to the edge.
const NAME = 5
const TO_FOOT = 0.3

const WRITTEN = { day: { day: 'numeric', month: 'short' }, month: { month: 'short' } } as const

export function DateNames({ dates, g, height }: Props): ReactNode {
  const { fmt } = useApp()
  const room = Math.floor((g.right - g.left) / (g.font * NAME))
  return dateTicks(dates, room).map(({ i, kind }) => {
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
  })
}
