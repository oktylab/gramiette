import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useEffect,
  useState,
} from 'react'
import { useAlong } from '@/page/gestures/useAlong'
import { ChartTable, type TableData } from './ChartTable'
import { DateNames } from './DateNames'
import { type Geometry, geometryOf } from './geometry'
import { nearest } from './nearest'
import { PlotTip } from './PlotTip'
import { type Readout, readoutText } from './readout'
import { useBox } from './useBox'
import type { ValueAxis } from './valueAxis'
import { ValueNames } from './ValueNames'

const HEIGHT_PX = 180

export interface PlotProps {
  label: string
  dates: string[]
  readout: (i: number) => Readout | null
  table: TableData
  height?: number | undefined
}

interface FramedPlotProps extends PlotProps {
  axis: ValueAxis
  format: (value: number) => string
  children: (g: Geometry) => ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

interface Plotted {
  plot: RefObject<HTMLElement | null>
  g: Geometry
  count: number
  isKnown: (i: number) => boolean
}

interface Pick {
  held: number | null
  handlers: {
    onKeyDown: (event: KeyboardEvent) => void
    onPointerDown: (event: PointerEvent<HTMLElement>) => void
    onPointerMove: (event: PointerEvent<HTMLElement>) => void
    onPointerUp: (event: PointerEvent<HTMLElement>) => void
    onPointerCancel: () => void
    onPointerLeave: (event: PointerEvent) => void
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function usePick({ plot, g, count, isKnown }: Plotted): Pick {
  const [at, setAt] = useState<number | null>(null)
  const held = at !== null && at < count ? at : null

  useEffect(() => {
    if (held === null) return
    const away = ({ target }: Event): void => {
      if (!(target instanceof Node && plot.current?.contains(target))) setAt(null)
    }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [held, plot])

  function point(event: PointerEvent<HTMLElement>): void {
    const i = nearest(event.clientX - event.currentTarget.getBoundingClientRect().left, count, g.x, isKnown)
    if (i >= 0) setAt(i)
  }

  const along = useAlong(point)
  function step(event: KeyboardEvent): void {
    if (event.key === 'Escape' && held !== null) return setAt(null)
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    const known = Array.from({ length: count }, (_, i) => i).filter(isKnown)
    const next =
      event.key === 'ArrowRight'
        ? known.find((i) => held === null || i > held)
        : known.findLast((i) => held === null || i < held)
    if (next !== undefined) setAt(next)
  }

  return {
    held,
    handlers: {
      onKeyDown: step,
      ...along,
      onPointerMove: (event) => (event.pointerType === 'mouse' ? point(event) : along.onPointerMove(event)),
      onPointerLeave: ({ pointerType }) => {
        if (pointerType === 'mouse') setAt(null)
      },
    },
  }
}
