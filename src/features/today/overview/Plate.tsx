import type { ReactElement, ReactNode } from 'react'
import type { Arc } from './ring/arc'
import { RingArc } from './ring/RingArc'

interface PlateProps {
  arcs: Arc[]
  /** what stands in the middle */
  children: ReactNode
}

// The day as a plate seen from above: its rim fills with what was eaten.
export function Plate({ arcs, children }: PlateProps): ReactElement {
  return (
    <span className="plate">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        {arcs.map((arc) => (
          <RingArc key={arc.id} arc={arc} />
        ))}
      </svg>
      <span className="plate-in">{children}</span>
    </span>
  )
}
