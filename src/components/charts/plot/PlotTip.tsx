import { type ReactElement, useLayoutEffect, useRef } from 'react'
import type { Readout } from './readout'

interface PlotTipProps {
  readout: Readout
  /** the middle of the place it is about, in px */
  x: number
  /** of the whole chart, in px */
  width: number
}

// Above its place, and never over an edge.
export function PlotTip({ readout, x, width }: PlotTipProps): ReactElement {
  const tip = useRef<HTMLDivElement>(null)
  // After every drawing, because its own width changes with the words.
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
