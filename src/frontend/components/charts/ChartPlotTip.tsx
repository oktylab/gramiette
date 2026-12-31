import { type ReactElement, useLayoutEffect, useRef } from 'react'
import type { ChartReadout } from '@/frontend/schemas/chartFrame'
import { ChartDot } from './ChartDot'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ChartPlotTipProps {
  readout: ChartReadout
  x: number
  width: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ChartPlotTip({ readout, x, width }: ChartPlotTipProps): ReactElement {
  const tip = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!tip.current) return
    const own = tip.current.offsetWidth
    tip.current.style.left = `${Math.max(0, Math.min(width - own, x - own / 2))}px`
  })
  return (
    <div
      ref={tip}
      className="pointer-events-none absolute top-0 left-0 z-1 grid max-w-full gap-1 rounded-field bg-float px-14 py-8 text-15/1.35 whitespace-nowrap shadow-map"
    >
      {readout.rows.map(({ name, value, color }) => (
        <span key={name ?? value} className="flex items-center gap-8">
          {color && <ChartDot color={color} />}
          {name && <span className="flex-1 text-label-2">{name}</span>}
          <b className="font-620 tabular-nums">{value}</b>
        </span>
      ))}
      <span className="text-14 text-label-2">{readout.when}</span>
    </div>
  )
}
