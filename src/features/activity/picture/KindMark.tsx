import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import type { ActivityKind } from '@/domain/activity'

// Where there is nothing to draw: before the first one of a kind, and for a route without a location.
export function KindMark({ kind }: { kind: ActivityKind }): ReactElement {
  return (
    <span className="act-mark">
      <Icon name={kind} />
    </span>
  )
}
