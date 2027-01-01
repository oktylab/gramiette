import type { ReactElement } from 'react'
import {
  type ChartBand,
  type ChartTableData,
  type ChartShape,
  type ChartReadout,
  type ChartGoal,
  type ChartLine,
  type ChartValues,
} from '@/frontend/schemas/chartFrame'
import { ChartPlot } from './ChartPlot'
import { CHART_LINE_LOOKS } from '@/frontend/config/charts/chartLooks'
import { isNear, valueAxis } from '@/frontend/utils/charts/chartValueAxis'
import { useApp } from '@/frontend/hooks/app/useApp'
import { formatCap } from '@/frontend/utils/format/formatCap'
import { ChartGoalLine } from './ChartGoalLine'
import { bandPath, linePath } from '@/frontend/utils/charts/chartPaths'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ChartLinesProps extends ChartShape {
  readout?: (i: number) => ChartReadout | null
  table?: ChartTableData
  lines: ChartLine[]
  dots?: ChartValues | undefined
  bands?: ChartBand[]
  goal?: ChartGoal | null
  format: (value: number) => string
  axis?: (value: number) => string
  least?: number
  hasZero?: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ChartLines(props: ChartLinesProps): ReactElement {
  const { t, fmt } = useApp()
  const { label, dates, lines, dots = [], bands = [], format, axis: short = format, least = 0, hasZero, height } = props
  const all = [...lines.map(({ values }) => values), dots, ...bands.flatMap(({ low, high }) => [low, high])]
  const drawn = all.flat().filter((value) => value !== null)
  const goal = props.goal && isNear(props.goal.value, drawn, least) ? props.goal : null
  const first = lines[0]?.values ?? []
  const day = (i: number): string =>
    formatCap(fmt.date(dates[i] ?? '', { weekday: 'short', day: 'numeric', month: 'short' }))
  const say = (i: number): ChartReadout | null => {
    const value = first[i] ?? null
    return value === null ? null : { when: day(i), rows: [{ value: format(value) }] }
  }
  const table = (): ChartTableData => ({
    columns: [t('common.date'), label],
    rows: dates.flatMap((date, i) => {
      const value = first[i] ?? null
      return value === null ? [] : [[formatCap(fmt.date(date)), format(value)]]
    }),
  })
  return (
    <ChartPlot
      label={label}
      dates={dates}
      axis={valueAxis([...drawn, goal?.value], { least, zero: hasZero })}
      format={short}
      readout={props.readout ?? say}
      table={props.table ?? table()}
      height={height}
    >
      {(g) => (
        <>
          {bands.map(({ low, high }, k) => (
            <path key={k} d={bandPath(low, high, g.x, g.y)} className="fill-card-3" />
          ))}
          {goal && <ChartGoalLine goal={goal} g={g} />}
          {dots.map(
            (value, i) =>
              value !== null && (
                <circle key={dates[i]} cx={g.x(i)} cy={g.y(value)} r={2.5} className="fill-label-3 opacity-70" />
              ),
          )}
          {lines.map(({ values, color, isAhead }, k) => {
            const known = values.flatMap((value, i) => (value === null ? [] : [{ value, i }]))
            const [only] = known
            if (only && known.length === 1) {
              const style = color ? { fill: color } : undefined
              return (
                <circle
                  key={k}
                  cx={g.x(only.i)}
                  cy={g.y(only.value)}
                  r={4}
                  className="fill-accent-line"
                  style={style}
                />
              )
            }
            const style = color ? { stroke: color } : undefined
            const look = isAhead ? CHART_LINE_LOOKS.ahead : CHART_LINE_LOOKS.plain
            return <path key={k} d={linePath(values, g.x, g.y)} className={look} style={style} />
          })}
        </>
      )}
    </ChartPlot>
  )
}
