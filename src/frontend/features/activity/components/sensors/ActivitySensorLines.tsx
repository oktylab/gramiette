import { type ReactElement, useId } from 'react'
import { ActivityGhostLines } from './ActivityGhostLines'
import { ACTIVITY_SENSOR_CHART } from '@/frontend/features/activity/config/activitySensors'
import { useActivityWayInk } from '@/frontend/features/activity/hooks/map/useActivityWayInk'
import type { ActivityCharted, ActivityReading } from '@/frontend/features/activity/schemas/activityCharts'
import {
  type ActivitySensorPlot,
  extremesOf,
  piecesOf,
  sensorYOf,
} from '@/frontend/features/activity/utils/sensors/activitySensorPlot'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivitySensorLinesProps {
  chart: ActivityCharted
  plot: ActivitySensorPlot
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivitySensorLines({ chart, plot }: ActivitySensorLinesProps): ReactElement {
  const { look, wave, worked, heard, range } = chart
  const id = useId()
  const { along } = useActivityWayInk()
  const { heightPx, dotPx } = ACTIVITY_SENSOR_CHART
  const { x, from, end } = plot
  const isHill = look === 'hill'
  const within = (all: ActivityReading[]): ActivityReading[] => all.filter(({ t }) => t >= from && t <= end)
  const thinned = (all: ActivityReading[]): ActivityReading[][] =>
    piecesOf(within(all)).map((piece) => extremesOf(piece, plot))
  const [lines, sensor] = [thinned(worked), thinned(heard)]
  const y = (value: number): number => sensorYOf(range, value)
  const known = (sensor.length && !(isHill && lines.length) ? sensor : lines).flat()
  const pathOf = (piece: ActivityReading[]): string =>
    piece.map(({ t, value }) => `${x(t).toFixed(1)} ${y(value).toFixed(1)}`).join('L')
  const paths = lines.map(pathOf)
  return (
    <>
      <ActivityGhostLines {...{ wave, plot, isHill }} known={known.map(({ t, value }) => ({ x: x(t), y: y(value) }))} />
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={heightPx} y2="0">
        {along.map((ink, i) => (
          <stop key={ink} offset={i / (along.length - 1)} stopColor={ink} />
        ))}
      </linearGradient>
      {isHill &&
        paths.map((path, i) => (
          <path
            key={i}
            className="opacity-16"
            fill={`url(#${id})`}
            d={`M${path}V${heightPx}H${path.split(' ', 1)[0] ?? 0}Z`}
          />
        ))}
      {isHill &&
        sensor
          .flat()
          .map(({ t, value }) => <circle key={t} className="fill-label-4" cx={x(t)} cy={y(value)} r={dotPx} />)}
      {paths.map((path, i) => (
        <path key={i} className="fill-none stroke-3 [stroke-linejoin:round]" stroke={`url(#${id})`} d={`M${path}`} />
      ))}
      {!isHill &&
        sensor
          .map(pathOf)
          .map((path, i) => (
            <path key={i} className="fill-none stroke-label-2 stroke-2 [stroke-linejoin:round]" d={`M${path}`} />
          ))}
    </>
  )
}
