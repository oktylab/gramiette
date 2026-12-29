import type { ReactElement } from 'react'
import { Icon, RowText } from '@/components/ui'
import { ACTIVITY_KINDS, type ActivityKind, WAY_OF } from '@/domain/activity'
import { useApp } from '@/page/app/useApp'

interface KindListProps {
  kind: ActivityKind
  onChoose: (kind: ActivityKind) => void
}

// Every kind, with what is recorded of it.
export function KindList({ kind, onChoose }: KindListProps): ReactElement {
  const { t } = useApp()
  return (
    <div>
      {ACTIVITY_KINDS.map((one) => (
        <button key={one} type="button" className="act-row" aria-pressed={one === kind} onClick={() => onChoose(one)}>
          <span className="act-small">
            <Icon name={one} />
          </span>
          <RowText title={t(`act.kind.${one}`)} subtitle={t(`act.way.${WAY_OF[one]}`)} />
          {one === kind && <Icon name="check" />}
        </button>
      ))}
    </div>
  )
}
