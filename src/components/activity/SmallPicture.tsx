import type { ReactElement } from 'react'
import type { ActivityLine } from '@/contracts/activities'
import { Icon } from '@/components/ui'
import { SIZE } from './SmallPicture.const'
import { drawingOf } from './drawingOf'

// The sign of what was done. Where a way was recorded, its line, with the sign small on its corner.
export function SmallPicture({ item }: { item: Pick<ActivityLine, 'kind' | 'detail'> }): ReactElement {
  const drawing = drawingOf(item.detail)
  return (
    <span className="act-small">
      {drawing ? (
        <>
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
            <path d={drawing} />
          </svg>
          <span className="act-sign">
            <Icon name={item.kind} />
          </span>
        </>
      ) : (
        <Icon name={item.kind} />
      )}
    </span>
  )
}
