import type { ReactElement } from 'react'
import { type ChartFrame, type ChartColumn, type ChartLevel, type ChartGoal } from '@/frontend/schemas/chartFrame'
import { ChartPlot } from './ChartPlot'
import { CHART_LINE_LOOKS } from '@/frontend/config/charts/chartLooks'
import { valueAxis } from '@/frontend/utils/charts/chartValueAxis'
import { ChartGoalLine } from './ChartGoalLine'
import { bandPath, barPath, barWidth, linePath } from '@/frontend/utils/charts/chartPaths'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ChartBarsProps extends ChartFrame {
  columns: ChartColumn[]
  level?: (ChartLevel | null)[] | undefined
  goal?: ChartGoal | null
  format: (value: number) => string
  axis?: (value: number) => string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ChartBars({
  columns,
  level,
  goal,
  format,
  axis: short = format,
  ...plot
}: ChartBarsProps): ReactElement {
  const low = level?.map((one) => one && one.value - one.sd) ?? []
  const high = level?.map((one) => one && one.value + one.sd) ?? []
  const axis = valueAxis([...columns.map(({ value }) => value), ...high, goal?.value], { zero: true })
  return (
    <ChartPlot {...plot} axis={axis} format={short}>
      {(g) => (
        <>
          {columns.map(({ value, isQuiet }, i) => {
            if (value === null) return null
            const width = barWidth(g.slot)
            const path = barPath(g.x(i) - width / 2, width, g.y(Math.max(0, value)), g.y(0))
            return <path key={plot.dates[i]} d={path} className={isQuiet ? 'fill-label-4' : 'fill-accent-line'} />
          })}
          {level && (
            <>
              <path d={bandPath(low, high, g.x, g.y)} className="fill-card-3 opacity-55" />
              <path
                d={linePath(
                  level.map((one) => one && one.value),
                  g.x,
                  g.y,
                )}
                className={CHART_LINE_LOOKS.level}
              />
            </>
          )}
          {goal && <ChartGoalLine goal={goal} g={g} />}
        </>
      )}
    </ChartPlot>
  )
}
