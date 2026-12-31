import { type ReactElement, useEffect, useRef } from 'react'
import type { MarkMoveName } from '@/frontend/config/mark/markMotion'
import { uiMarkPicture } from '@/frontend/utils/ui/uiMarkPicture'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiMovingMarkProps {
  says: string
  what?: string
  size?: number
  move?: MarkMoveName
  color?: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiMovingMark({
  says,
  what,
  size = 56,
  move,
  color = 'var(--color-label-2)',
}: UiMovingMarkProps): ReactElement {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => (host.current ? window.__moveMark?.(host.current, move) : undefined), [move, size, color])
  return (
    <div className="grid w-full grid-cols-1 justify-items-center gap-16 text-label-2">
      <div
        ref={host}
        className="mark"
        style={{ '--mark': `${size}px`, color }}
        dangerouslySetInnerHTML={{ __html: uiMarkPicture() }}
      />
      <p className="flex max-w-full gap-[0.3em] whitespace-nowrap">
        <span role="status">{says}</span>
        {what && <b className="-me-cut truncate pe-cut font-650 text-label tabular-nums">{what}</b>}
      </p>
    </div>
  )
}
