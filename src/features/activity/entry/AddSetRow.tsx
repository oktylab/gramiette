import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'

export function AddSetRow({ label, onAdd }: { label: string; onAdd: () => void }): ReactElement {
  return (
    <button type="button" className="lrow act-more" onClick={onAdd}>
      <Icon name="plus" />
      <span className="lrow-m">{label}</span>
    </button>
  )
}
