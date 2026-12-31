import type { ReactElement } from 'react'
import type { ACTIVITY_GRAPH, ACTIVITY_REPLAY } from '@/frontend/features/activity/config/activityGraph'
import { useActivityWayInk } from '@/frontend/features/activity/hooks/map/useActivityWayInk'
import { type ActivityGraphBar, topSpeed } from '@/frontend/features/activity/utils/parts/activityWayBars'
import { inkAlong } from '@/frontend/utils/map/mapInk'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityGraphBarsProps {
  bars: ActivityGraphBar[]
  width: number
  size: typeof ACTIVITY_GRAPH | typeof ACTIVITY_REPLAY
  gone?: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityGraphBars({ bars, width, size, gone }: ActivityGraphBarsProps): ReactElement {
  const { heightPx, edgePx, barPx } = size
  const ink = useActivityWayInk()
  const most = topSpeed(bars)
  const each = (width - 2 * edgePx) / bars.length
  return (
    <>
      {bars.map(({ is, kmh, share }, i) => {
        if (is === 'none' || (is === 'unsure' && gone !== undefined)) return null
        const high = Math.max(barPx, (kmh / most) * (heightPx - 2 * edgePx))
        const color = is === 'still' ? ink.stop : inkAlong(ink, share)
        const isAhead = is !== 'still' && gone !== undefined && (i + 0.5) / bars.length > gone
        const box = {
          x: edgePx + (i + 0.5) * each - barPx / 2,
          y: (heightPx - high) / 2,
          width: barPx,
          height: high,
          rx: barPx / 2,
        }
        if (is === 'unsure') return <rect key={i} {...box} className="fill-none stroke-[1.25]" stroke={color} />
        return <rect key={i} {...box} fill={isAhead ? 'var(--color-card-3)' : color} />
      })}
    </>
  )
}
