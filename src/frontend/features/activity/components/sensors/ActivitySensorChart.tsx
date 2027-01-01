import type { ReactElement } from 'react'
import { ActivitySensorDrawing } from './ActivitySensorDrawing'
import { ActivitySlider } from './ActivitySlider'
import { ACTIVITY_PLAY, ACTIVITY_SENSOR_CHART } from '@/frontend/features/activity/config/activitySensors'
import { useActivityChartWords } from '@/frontend/features/activity/hooks/sensors/useActivityChartWords'
import type {
  ActivityChartHand,
  ActivityCharted,
  ActivityChartMoment,
} from '@/frontend/features/activity/schemas/activityCharts'
import {
  type ActivitySensorPlot,
  seenAt,
  sensorYOf,
} from '@/frontend/features/activity/utils/sensors/activitySensorPlot'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { MapShownWay } from '@/frontend/schemas/map/mapView'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivitySensorChartProps {
  chart: ActivityCharted
  way: MapShownWay | null
  plot: ActivitySensorPlot
  moment: ActivityChartMoment
  hand: ActivityChartHand
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivitySensorChart({ chart, way, plot, moment, hand }: ActivitySensorChartProps): ReactElement {
  const { t } = useApp()
  const words = useActivityChartWords()
  const { heightPx, seenPx } = ACTIVITY_SENSOR_CHART
  const { width, from, span, x } = plot
  const { at, isBack, isGliding } = moment
  const { one, quiet } = seenAt(chart, at)
  const name = t(chart.name)
  const value = one && words[chart.says](one.value)
  const ago = quiet === null ? null : t('activity.sensor.ago', { seconds: quiet })
  const isToCome = chart.leads.every((who) => !chart[who].length)
  const isDotted = !!one && (chart.look === 'hill' || chart.look === 'line')
  return (
    <section className="snap-start pb-16">
      <ActivitySlider
        label={name}
        value={{ max: Math.round(from + span), now: Math.round(at), says: `${name} ${value ?? ago ?? ''}`.trim() }}
        px={width}
        hand={hand}
      >
        <p className="flex h-28 items-center justify-between text-16/1 whitespace-nowrap text-label-2 tabular-nums">
          <span>{name}</span>
          {value && <b className="font-600 text-label">{value}</b>}
          {ago && <span>{ago}</span>}
          {isToCome && <i className="h-8 w-44 rounded-pill bg-card-3" />}
        </p>
        <svg className="block overflow-visible" width={width} height={heightPx} aria-hidden="true">
          <ActivitySensorDrawing {...{ chart, way, plot }} />
          <g
            className="transition-transform ease-linear"
            style={{
              transform: `translateX(${x(at)}px)`,
              transitionDuration: `${isGliding ? ACTIVITY_PLAY.tickMs : 0}ms`,
            }}
          >
            {isBack && <line className="stroke-label stroke-2" y1="2" y2={heightPx} />}
            {isDotted && (
              <circle className="fill-label stroke-layer stroke-2" cy={sensorYOf(chart.range, one.value)} r={seenPx} />
            )}
          </g>
        </svg>
      </ActivitySlider>
    </section>
  )
}
