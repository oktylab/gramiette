import type { ReactElement } from 'react'
import type { ActivityLine } from '@/contracts/activities'
import { Icon } from '@/components/ui'
import { SIZE } from './SmallPicture.const'
import { drawingOf } from './drawingOf'

// What was done, as a drawing of a few lines: the way of a walk, the sets of the gym, the lanes of a pool.
export function SmallPicture({ item }: { item: Pick<ActivityLine, 'kind' | 'detail'> }): ReactElement {
  const drawing = drawingOf(item.detail)
  return (
    <span className="act-small">
      {drawing ? (
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
          <path d={drawing} />
        </svg>
      ) : (
        <Icon name={item.kind} />
      )}
    </span>
  )
}
