'use client'
import { type ReactElement, useEffect, useRef } from 'react'
import type { MarkMove } from '@/config/markMoves'
import { MARK_PICTURE } from '@/page/mark/markPicture'
import { SIZE } from './MovingMark.const'

interface MovingMarkProps {
  /** what goes on, in a word */
  says: string
  /** with what: the name of a file, or how many of how many */
  what?: string | undefined
  /** px */
  size?: number
  /** goes on and on; left out, one by chance */
  move?: MarkMove
  /** any colour of CSS; left out, that of quiet text */
  color?: string
}

// The logo in motion, wherever somebody has to wait, and under it what for. The first screen draws the same logo without a
// word, before any component is there.
export function MovingMark({ says, what, size = SIZE, move, color = 'var(--label-2)' }: MovingMarkProps): ReactElement {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => (host.current ? window.__moveMark?.(host.current, move) : undefined), [move, size, color])
  return (
    <div className="waits">
      <div
        ref={host}
        className="mark"
        style={{ '--mark': `${size}px`, color }}
        dangerouslySetInnerHTML={{ __html: MARK_PICTURE }}
      />
      <p>
        <span role="status">{says}</span>
        {what && <b className="num">{what}</b>}
      </p>
    </div>
  )
}
