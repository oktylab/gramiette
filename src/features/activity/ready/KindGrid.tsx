import type { ReactElement } from 'react'
import { ACTIVITY_KINDS, type ActivityKind } from '@/domain/activity'
import { KindTile } from './KindTile'

interface KindGridProps {
  kind: ActivityKind | null
  onChoose: (kind: ActivityKind) => void
}

export function KindGrid({ kind, onChoose }: KindGridProps): ReactElement {
  return (
    <div className="act-kinds all">
      {ACTIVITY_KINDS.map((one) => (
        <KindTile key={one} kind={one} isChosen={one === kind} onChoose={onChoose} />
      ))}
    </div>
  )
}
