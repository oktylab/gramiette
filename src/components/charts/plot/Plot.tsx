import type { ReactElement, ReactNode } from 'react'
import { ChartTable, type TableData } from './ChartTable'
import { DateNames } from './DateNames'
import { type Geometry, geometryOf } from './geometry'
import { PlotTip } from './PlotTip'
import { type Readout, readoutText } from './readout'
import { useBox } from './useBox'
import { usePick } from './usePick'
import type { ValueAxis } from './valueAxis'
import { ValueNames } from './ValueNames'
import { HEIGHT_PX } from './Plot.const'

export interface PlotProps {
  label: string
  /** each day, or the first day of each column */
  dates: string[]
  /** what is at one place; null where nothing is known */
  readout: (i: number) => Readout | null
  /** the same numbers for a screen reader */
  table: TableData
  /** in px */
  height?: number | undefined
}

interface FramedPlotProps extends PlotProps {
  axis: ValueAxis
  /** a value on the axis */
  format: (value: number) => string
  children: (g: Geometry) => ReactNode
}

// The frame every chart is drawn in: a few hairlines, names under the axis, and what one place says.
export function Plot({
  label,
  dates,
  readout,
  table,
  height = HEIGHT_PX,
  axis,
  format,
  children,
}: FramedPlotProps): ReactElement {
  const [plot, { width, font }] = useBox()
  const count = dates.length
  const names = axis.ticks.map((tick) => (axis.isBlank ? '' : format(tick)))
  const g = geometryOf({ width, height, font, count, axis, names })
  const { held, handlers } = usePick({ plot, g, count, isKnown: (i) => readout(i) !== null })
  const shown = held === null ? null : readout(held)
  const last = Math.max(0, count - 1)
  return (
    <div className="plot-w">
      <div
        ref={plot}
        className="plot"
        style={{ height }}
        tabIndex={0}
        role="slider"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={held ?? last}
        aria-valuetext={shown ? readoutText(shown) : label}
        {...handlers}
      >
        {width > 0 && (
          <svg width={width} height={height} aria-hidden="true">
            <ValueNames ticks={axis.ticks} names={names} g={g} width={width} />
            <DateNames dates={dates} g={g} height={height} />
            {children(g)}
            {held !== null && shown && (
              <line x1={g.x(held)} x2={g.x(held)} y1={g.top} y2={g.bottom} className="plot-at" />
            )}
          </svg>
        )}
        {held !== null && shown && <PlotTip readout={shown} x={g.x(held)} width={width} />}
      </div>
      <ChartTable {...table} caption={label} hidden />
    </div>
  )
}
