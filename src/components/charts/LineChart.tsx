import type { ReactElement } from 'react'
import type { TableData } from '@/components/charts/plot/ChartTable'
import { isNear } from '@/components/charts/plot/nearest'
import { Plot, type PlotProps } from '@/components/charts/plot/Plot'
import type { Readout } from '@/components/charts/plot/readout'
import { valueAxis } from '@/components/charts/plot/valueAxis'
import { useApp } from '@/page/app/useApp'
import { cap } from '@/page/format/cap'
import { type Goal, GoalLine } from './GoalLine'
import { bandPath } from './linePath'
import { type Line, LineShape } from './LineShape'
import type { Values } from './values'

const CHART_DOT_PX = 2.5

interface LineChartProps extends Omit<PlotProps, 'readout' | 'table'>, Partial<Pick<PlotProps, 'readout' | 'table'>> {
  lines: Line[]
  dots?: Values | undefined
  bands?: { low: Values; high: Values }[] | undefined
  goal?: Goal | null | undefined
  format: (value: number) => string
  axis?: ((value: number) => string) | undefined
  least?: number | undefined
  zero?: boolean | undefined
}

export function LineChart(props: LineChartProps): ReactElement {
  const { t, fmt } = useApp()
  const { label, dates, lines, dots = [], bands = [], format, axis: short = format, least = 0, zero, height } = props
  const all = [...lines.map(({ values }) => values), dots, ...bands.flatMap(({ low, high }) => [low, high])]
  const drawn = all.flat().filter((value) => value !== null)
  const goal = props.goal && isNear(props.goal.value, drawn, least) ? props.goal : null
  const first = lines[0]?.values ?? []
  const day = (i: number): string => cap(fmt.date(dates[i] ?? '', { weekday: 'short', day: 'numeric', month: 'short' }))
  const say = (i: number): Readout | null => {
    const value = first[i] ?? null
    return value === null ? null : { when: day(i), rows: [{ value: format(value) }] }
  }
  const table = (): TableData => ({
    columns: [t('common.date'), label],
    rows: dates.flatMap((date, i) => {
      const value = first[i] ?? null
      return value === null ? [] : [[cap(fmt.date(date)), format(value)]]
    }),
  })
  return (
    <Plot
      label={label}
      dates={dates}
      axis={valueAxis([...drawn, goal?.value], { least, zero })}
      format={short}
      readout={props.readout ?? say}
      table={props.table ?? table()}
      height={height}
    >
      {(g) => (
        <>
          {bands.map(({ low, high }, k) => (
            <path key={k} d={bandPath(low, high, g.x, g.y)} className="plot-band" />
          ))}
          {goal && <GoalLine goal={goal} g={g} />}
          {dots.map(
            (value, i) =>
              value !== null && (
                <circle key={dates[i]} cx={g.x(i)} cy={g.y(value)} r={CHART_DOT_PX} className="plot-dot" />
              ),
          )}
          {lines.map((line, k) => (
            <LineShape key={k} line={line} g={g} />
          ))}
        </>
      )}
    </Plot>
  )
}
