import { type ReactElement, useId } from 'react'
import { useWayInk } from '@/features/activity/map/way/ink/useWayInk'
import { drawnPlaces, type Hill } from './graphLine'
import { EDGE, HEIGHT } from './Graph.const'

interface GraphHillProps {
  hill: Hill
  /** where each place stands, in px */
  x: (i: number) => number
  at: number | null
}

// A line and the ground under it, in the inks the line has on the map: the one says what the other means.
export function GraphHill({ hill, x, at }: GraphHillProps): ReactElement {
  const id = useId()
  const { along } = useWayInk()
  const { values, least, fromZero, ends } = hill
  const lowest = fromZero ? 0 : Math.min(...values)
  const highest = Math.max(...values)
  const spare = Math.max(0, least - (highest - lowest)) / 2
  const [low, high] = [lowest - spare, highest + spare]
  const y = (value: number): number =>
    high === low ? HEIGHT / 2 : HEIGHT - EDGE - ((value - low) / (high - low)) * (HEIGHT - 3 * EDGE)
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
      <path className="hill" fill={ink} d={`${path}V${HEIGHT}H${x(0).toFixed(1)}Z`} />
      <path className="line" stroke={ink} d={path} />
      {at !== null && <circle cx={x(at)} cy={y(values[at] ?? 0)} r="5" />}
    </>
  )
}
