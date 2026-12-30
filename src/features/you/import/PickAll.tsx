import type { ReactElement } from 'react'
import { Icon, RowText } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { type FoundItem, newIn } from './foundItem'

interface PickAllProps {
  items: FoundItem[]
  picked: ReadonlySet<string>
  onPick: (ids: string[]) => void
}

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
