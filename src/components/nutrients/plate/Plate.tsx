import type { ReactElement, ReactNode } from 'react'
import type { Arc } from './arcs'
import { RingArc } from './RingArc'

interface PlateProps {
  arcs: Arc[]
  children: ReactNode
}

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
