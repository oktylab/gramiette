import type { ReactElement } from 'react'
import type { ActivityLine } from '@/contracts/activities'
import { drawingOf } from './drawingOf'
import { SIZE } from './SmallPicture.const'

// The way that was gone, as one line.
export function SmallPicture({ item }: { item: Pick<ActivityLine, 'outline'> }): ReactElement {
  return (
    <span className="act-small">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
        <path d={drawingOf(item.outline)} />
      </svg>
    </span>
  )
}
