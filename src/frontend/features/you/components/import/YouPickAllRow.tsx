import type { ReactElement } from 'react'
import { UiRowText } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { type YouFoundItem, newIn } from '@/frontend/features/you/services/youFoundItem'
import { ActivityRowFrame } from '@/frontend/components/activity/ActivityRowFrame'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouPickAllRowProps {
  items: YouFoundItem[]
  picked: ReadonlySet<string>
  onPick: (ids: string[]) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouPickAllRow({ items, picked, onPick }: YouPickAllRowProps): ReactElement | null {
  const { t } = useApp()
  const all = [...newIn(items)]
  if (all.length < 2) return null
  const isAll = picked.size === all.length
  return (
    <ActivityRowFrame isPicked={isAll} onClick={() => onPick(isAll ? [] : all)}>
      <UiRowText title={t('you.import.all')} />
    </ActivityRowFrame>
  )
}
