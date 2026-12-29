import type { ReactElement } from 'react'
import { lanes } from './lanes'
import { useDrawing } from './useDrawing'

const EDGE = 14
// px between two lines, or they run into one
const LEAST_STEP = 5

interface PoolProps {
  lengths: number
  /** of the last time */
  last: number
}

// The pool from above. Each length is a line in it, there and back.
export function Pool({ lengths, last }: PoolProps): ReactElement {
  const [box, { width, height }] = useDrawing()
  const room = Math.max(0, height - 2 * EDGE)
  const most = Math.max(2, Math.floor(room / LEAST_STEP))
  // in a small picture a line stands for several lengths
  const every = Math.ceil(Math.max(last, lengths) / most) || 1
  const count = Math.max(2, Math.ceil(Math.max(last, lengths) / every))
  const step = room / (count - 1)
  const way = (many: number): string =>
    lanes(Math.ceil(many / every), { left: EDGE, right: width - EDGE, top: EDGE, step })
  const stroke = Math.max(1, Math.min(3, step * 0.4))
  return (
    <div ref={box} className="act-pool">
      {width > 0 && height > 2 * EDGE && (
        <svg width={width} height={height} aria-hidden="true">
          <rect width={width} height={height} rx="16" />
          <path className="was" strokeWidth={stroke} d={way(last)} />
          <path className="is" strokeWidth={stroke} d={way(lengths)} />
        </svg>
      )}
    </div>
  )
}
