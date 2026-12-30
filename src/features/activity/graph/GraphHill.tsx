import { type ReactElement, useId } from 'react'
import { useWayInk } from '@/features/activity/line/useWayInk'
import { drawnPlaces, EDGE, HEIGHT, type Hill } from './graphLine'

interface GraphHillProps {
  hill: Hill
  x: (i: number) => number
  at: number | null
}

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
