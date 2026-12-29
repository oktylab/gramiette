import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import type { ActivityKind } from '@/domain/activity'
import { useApp } from '@/page/app/useApp'
import { KindTile } from './KindTile'

interface KindPickerProps {
  kind: ActivityKind
  near: ActivityKind[]
  onChoose: (kind: ActivityKind) => void
  onMore: () => void
}

export function KindPicker({ kind, near, onChoose, onMore }: KindPickerProps): ReactElement {
  const { t } = useApp()
  return (
    <div className="act-kinds">
      {near.map((one) => (
        <KindTile key={one} kind={one} isChosen={one === kind} onChoose={onChoose} />
      ))}
      <button type="button" onClick={onMore}>
        <Icon name="more" />
        <span>{t('common.more')}</span>
      </button>
    </div>
  )
}
