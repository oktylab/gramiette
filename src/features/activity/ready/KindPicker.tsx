import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import type { ActivityKind } from '@/domain/activity'
import { useApp } from '@/page/app/useApp'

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
        <button
          key={one}
          type="button"
          className={one === kind ? 'on' : undefined}
          aria-pressed={one === kind}
          onClick={() => onChoose(one)}
        >
          <Icon name={one} fill={one === kind} />
          <span>{t(`act.kind.${one}`)}</span>
        </button>
      ))}
      <button type="button" onClick={onMore}>
        <Icon name="more" />
        <span>{t('common.more')}</span>
      </button>
    </div>
  )
}
