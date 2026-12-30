import type { ReactElement } from 'react'
import { LIVE } from '@/config/activity'
import { useWayInk } from '@/features/activity/line/useWayInk'
import { inkAlong } from '@/rules/map/ink'
import { EDGE, HEIGHT } from './graphLine'
import type { GraphBar } from './wayBars'

const BAR = 5

interface GraphBarsProps {
  bars: GraphBar[]
  width: number
}

export function GraphBars({ bars, width }: GraphBarsProps): ReactElement {
  const ink = useWayInk()
  const most = Math.max(LIVE.barFull, ...bars.map(({ kmh }) => kmh))
  const each = (width - 2 * EDGE) / bars.length
  return (
    <>
      {bars.map(({ is, kmh, share }, i) => {
        const high = Math.max(BAR, (kmh / most) * (HEIGHT - 2 * EDGE))
        const color = is === 'still' ? ink.stop : inkAlong(ink, share)
        const box = {
          x: EDGE + (i + 0.5) * each - BAR / 2,
          y: (HEIGHT - high) / 2,
          width: BAR,
          height: high,
          rx: BAR / 2,
        }
        if (is === 'none') return null
        return (
          <rect key={i} {...box} {...(is === 'unsure' ? { className: 'guess', stroke: color } : { fill: color })} />
        )
      })}
    </>
  )
}
