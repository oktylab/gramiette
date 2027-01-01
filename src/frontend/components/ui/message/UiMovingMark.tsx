import type { ReactElement } from 'react'
import { MOVING_MARK } from '@/frontend/config/mark/movingMark.gen'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiMovingMarkProps {
  says: string
  what?: string
  size?: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiMovingMark({ says, what, size = 56 }: UiMovingMarkProps): ReactElement {
  return (
    <div className="grid w-full grid-cols-1 justify-items-center gap-16 text-label-2">
      <div className="mark" style={{ '--mark': `${size}px` }} dangerouslySetInnerHTML={{ __html: MOVING_MARK }} />
      <p className="flex max-w-full flex-wrap justify-center gap-x-[0.3em] text-center tabular-nums">
        <span role="status">{says}</span>
        {what && <b className="max-w-full font-650 wrap-anywhere text-label">{what}</b>}
      </p>
    </div>
  )
}
