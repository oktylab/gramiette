import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import type { Side } from '@/features/activity/edit/tiles/saidOn'
import { useApp } from '@/page/app/useApp'

interface StripAddProps {
  side: Side
  onAdd: () => void
}

// Beside the strip: a part that the phone never recorded comes there.
export function StripAdd({ side, onAdd }: StripAddProps): ReactElement {
  const { t } = useApp()
  const label = t(side === 'from' ? 'act.edit.before' : 'act.edit.after')
  return (
    <button type="button" className="edit-add" data-side={side} aria-label={label} onClick={onAdd}>
      <Icon name="plus" />
    </button>
  )
}
