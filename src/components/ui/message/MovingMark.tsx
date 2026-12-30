'use client'
import { type ReactElement, useEffect, useRef } from 'react'
import type { MarkMove } from '@/config/mark'
import { MARK_PICTURE } from '@/page/wait/markPicture'

const SIZE = 56

interface MovingMarkProps {
  says: string
  what?: string | undefined
  size?: number
  move?: MarkMove
  color?: string
}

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
