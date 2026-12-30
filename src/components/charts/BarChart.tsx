import type { ReactElement } from 'react'
import { barWidth } from '@/components/charts/plot/nearest'
import { Plot, type PlotProps } from '@/components/charts/plot/Plot'
import { valueAxis } from '@/components/charts/plot/valueAxis'
import { type Goal, GoalLine } from './GoalLine'
import { bandPath, barPath, linePath } from './linePath'

interface Column {
  value: number | null
  quiet?: boolean
}

export interface Level {
  value: number
  sd: number
}

interface BarChartProps extends PlotProps {
  columns: Column[]
  level?: (Level | null)[] | undefined
  goal?: Goal | null | undefined
  format: (value: number) => string
  axis?: ((value: number) => string) | undefined
}

export function BarChart({ columns, level, goal, format, axis: short = format, ...plot }: BarChartProps): ReactElement {
  const low = level?.map((one) => one && one.value - one.sd) ?? []
  const high = level?.map((one) => one && one.value + one.sd) ?? []
  const axis = valueAxis([...columns.map(({ value }) => value), ...high, goal?.value], { zero: true })
  return (
    <Plot {...plot} axis={axis} format={short}>
      {(g) => (
        <>
          {columns.map(({ value, quiet }, i) => {
            if (value === null) return null
            const width = barWidth(g.slot)
            const path = barPath(g.x(i) - width / 2, width, g.y(Math.max(0, value)), g.y(0))
            return <path key={plot.dates[i]} d={path} className={quiet ? 'plot-bar quiet' : 'plot-bar'} />
          })}
          {level && (
            <>
              <path d={bandPath(low, high, g.x, g.y)} className="plot-band over" />
              <path
                d={linePath(
                  level.map((one) => one && one.value),
                  g.x,
                  g.y,
                )}
                className="plot-line level"
              />
            </>
          )}
          {goal && <GoalLine goal={goal} g={g} />}
        </>
      )}
    </Plot>
  )
}
