import type { ReactElement } from 'react'
import { Icon, RowText } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { FoundItem } from './FoundItem'
import { newIn } from './newIn'

interface PickAllProps {
  items: FoundItem[]
  picked: ReadonlySet<string>
  onPick: (ids: string[]) => void
}

// All of them or none, above the first. For a single one there is nothing to choose.
export function PickAll({ items, picked, onPick }: PickAllProps): ReactElement | null {
  const { t } = useApp()
  const all = [...newIn(items)]
  if (all.length < 2) return null
  const isAll = picked.size === all.length
  return (
    <button type="button" className="act-row" aria-pressed={isAll} onClick={() => onPick(isAll ? [] : all)}>
      <RowText title={t('you.import.all')} />
      <span className="tick">{isAll && <Icon name="check" />}</span>
    </button>
  )
}
