import type { ReactElement } from 'react'
import { AppLogo, Icon } from '@/components/ui'
import type { ActivityLine } from '@/contracts/activities'
import { drawingOf } from './drawingOf'
import { SIZE } from './SmallPicture.const'

// The way that was gone, as one line, and in its corner the app it was brought from.
export function SmallPicture({
  item: { kind, outline, fromApp },
}: {
  item: Pick<ActivityLine, 'kind' | 'outline' | 'fromApp'>
}): ReactElement {
  return (
    <span className="act-small">
      {outline.length > 0 ? (
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
          <path d={drawingOf(outline)} />
        </svg>
      ) : (
        <Icon name={kind} />
      )}
      {fromApp && <AppLogo app={fromApp} isAlone />}
    </span>
  )
}
