import type { ReactElement, ReactNode } from 'react'
import type { ChartFrame } from '@/frontend/schemas/chartFrame'
import { ChartTable } from './ChartTable'
import { ChartDateNames } from './ChartDateNames'
import { type ChartGeometry, geometryOf } from '@/frontend/utils/charts/chartGeometry'
import { useChartPick } from '@/frontend/hooks/useChartPick'
import { ChartPlotTip } from './ChartPlotTip'
import { useUiSize } from '@/frontend/hooks/ui/useUiSize'
import type { ChartValueAxis } from '@/frontend/utils/charts/chartValueAxis'
import { ChartValueNames } from './ChartValueNames'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ChartPlotProps extends ChartFrame {
  axis: ChartValueAxis
  format: (value: number) => string
  children: (g: ChartGeometry) => ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ChartPlot({
  label,
  dates,
  readout,
  table,
  height = 180,
  axis,
  format,
  children,
}: ChartPlotProps): ReactElement {
  const [plot, { width, font }] = useUiSize()
  const count = dates.length
  const names = axis.ticks.map((tick) => (axis.isBlank ? '' : format(tick)))
  const g = geometryOf({ width, height, font, count, axis, names })
  const { held, handlers } = useChartPick({ plot, g, count, isKnown: (i) => readout(i) !== null })
  const shown = held === null ? null : readout(held)
  const last = Math.max(0, count - 1)
  return (
    <div className="min-w-0">
      <div
        ref={plot}
        className="relative touch-pan-y outline-offset-6 select-none"
        style={{ height }}
        tabIndex={0}
        role="slider"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={held ?? last}
        aria-valuetext={
          shown
            ? `${shown.when}: ${shown.rows.map(({ name, value }) => (name ? `${name} ${value}` : value)).join(', ')}`
            : label
        }
        {...handlers}
      >
        {width > 0 && (
          <svg className="overflow-visible" width={width} height={height} aria-hidden="true">
            <ChartValueNames ticks={axis.ticks} names={names} g={g} width={width} />
            <ChartDateNames dates={dates} g={g} height={height} />
            {children(g)}
            {held !== null && shown && (
              <line x1={g.x(held)} x2={g.x(held)} y1={g.top} y2={g.bottom} className="stroke-label-3" />
            )}
          </svg>
        )}
        {held !== null && shown && <ChartPlotTip readout={shown} x={g.x(held)} width={width} />}
      </div>
      <ChartTable {...table} caption={label} />
    </div>
  )
}
