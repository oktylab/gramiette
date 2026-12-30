import { type ReactElement, useLayoutEffect, useRef } from 'react'
import type { Readout } from './readout'

interface PlotTipProps {
  readout: Readout
  x: number
  width: number
}

export function PlotTip({ readout, x, width }: PlotTipProps): ReactElement {
  const tip = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!tip.current) return
    const own = tip.current.offsetWidth
    tip.current.style.left = `${Math.max(0, Math.min(width - own, x - own / 2))}px`
  })
  return (
    <div ref={tip} className="plot-tip">
      {readout.rows.map(({ name, value, color }) => (
        <span key={name ?? value}>
          {color && <i style={{ background: color }} />}
          {name && <em>{name}</em>}
          <b className="num">{value}</b>
        </span>
      ))}
      <span className="plot-when">{readout.when}</span>
    </div>
  )
}
