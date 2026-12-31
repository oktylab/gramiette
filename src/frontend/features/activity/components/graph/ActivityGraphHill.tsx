import { ACTIVITY_GRAPH } from '@/frontend/features/activity/config/activityGraph'
import { type ReactElement, useId } from 'react'
import { useActivityWayInk } from '@/frontend/features/activity/hooks/map/useActivityWayInk'
import { drawnPlaces, type ActivityHill } from '@/frontend/features/activity/utils/graph/activityGraphLine'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityGraphHillProps {
  hill: ActivityHill
  x: (i: number) => number
  at: number | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityGraphHill({ hill, x, at }: ActivityGraphHillProps): ReactElement {
  const { heightPx, edgePx } = ACTIVITY_GRAPH
  const id = useId()
  const { along } = useActivityWayInk()
  const { values, least, fromZero, ends } = hill
  const lowest = fromZero ? 0 : Math.min(...values)
  const highest = Math.max(...values)
  const spare = Math.max(0, least - (highest - lowest)) / 2
  const [low, high] = [lowest - spare, highest + spare]
  const y = (value: number): number =>
    high === low ? heightPx / 2 : heightPx - edgePx - ((value - low) / (high - low)) * (heightPx - 3 * edgePx)
  const path = `M${drawnPlaces(values.length)
    .map((i) => `${x(i).toFixed(1)} ${y(values[i] ?? 0).toFixed(1)}`)
    .join('L')}`
  const ink = `url(#${id})`
  return (
    <>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={y(ends[0])} y2={y(ends[1])}>
        {along.map((color, i) => (
          <stop key={color} offset={i / (along.length - 1)} stopColor={color} />
        ))}
      </linearGradient>
      <path className="opacity-16" fill={ink} d={`${path}V${heightPx}H${x(0).toFixed(1)}Z`} />
      <path className="fill-none stroke-3 [stroke-linejoin:round]" stroke={ink} d={path} />
      {at !== null && <circle className="fill-label" cx={x(at)} cy={y(values[at] ?? 0)} r="5" />}
    </>
  )
}
