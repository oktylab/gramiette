import type { ReactElement } from 'react'
import { ChartScaleBars } from '@/frontend/components/charts/ChartScaleBars'
import { useActivityWayInk } from '@/frontend/features/activity/hooks/map/useActivityWayInk'
import { type ActivityGraphBar, topSpeed } from '@/frontend/features/activity/utils/parts/activityWayBars'
import { inkAlong } from '@/frontend/utils/map/mapInk'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityGraphBarsProps {
  bars: ActivityGraphBar[]
  width: number
  size: { heightPx: number; edgePx: number; barPx: number }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityGraphBars({ bars, width, size }: ActivityGraphBarsProps): ReactElement {
  const ink = useActivityWayInk()
  const most = topSpeed(bars)
  const drawn = bars.map(({ is, kmh, share }) => {
    const isDim = is === 'none' || is === 'ahead'
    const color = is === 'still' ? ink.stop : inkAlong(ink, share)
    return { share: kmh / most, ink: isDim ? 'var(--color-card-3)' : color, isHollow: is === 'unsure' }
  })
  return <ChartScaleBars bars={drawn} width={width} size={size} />
}
