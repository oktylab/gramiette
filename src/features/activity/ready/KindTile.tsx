import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import type { ActivityKind } from '@/domain/activity'
import { useApp } from '@/page/app/useApp'

interface KindTileProps {
  kind: ActivityKind
  isChosen: boolean
  onChoose: (kind: ActivityKind) => void
}

export function KindTile({ kind, isChosen, onChoose }: KindTileProps): ReactElement {
  const { t } = useApp()
  return (
    <button
      type="button"
      className={isChosen ? 'on' : undefined}
      aria-pressed={isChosen}
      onClick={() => onChoose(kind)}
    >
      <Icon name={kind} fill={isChosen} />
      <span>{t(`act.kind.${kind}`)}</span>
    </button>
  )
}
