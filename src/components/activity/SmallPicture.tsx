import type { ReactElement } from 'react'
import { AppLogo, Icon } from '@/components/ui'
import type { ActivityLine } from '@/contracts/activities'

const SIZE = 32

const EDGE = 4

const ROOM = SIZE - 2 * EDGE

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function drawingOf(outline: [number, number][]): string {
  return `M${outline.map(([x, y]) => `${EDGE + x * ROOM} ${EDGE + y * ROOM}`).join('L')}`
}
