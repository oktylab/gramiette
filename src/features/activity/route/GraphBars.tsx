import type { ReactElement } from 'react'
import { LIVE } from '@/config/activity'
import { inkAlong } from '@/features/activity/map/line/levelInks'
import { useWayInk } from '@/features/activity/map/way/ink/useWayInk'
import type { GraphBar } from './graphLine'
import { BAR, EDGE, HEIGHT } from './Graph.const'

interface GraphBarsProps {
  bars: GraphBar[]
  width: number
}

// The strip of the recording, all of it: a full bar was gone, a hollow one is a guess, a dot stood still. Each in the ink its
// place has on the map.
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
