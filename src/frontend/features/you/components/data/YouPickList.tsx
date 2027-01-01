import type { ReactElement } from 'react'
import { UiRowText } from '@/frontend/components/ui'
import { ActivityRowFrame } from '@/frontend/components/activity/ActivityRowFrame'
import { ActivityRows } from '@/frontend/components/activity/ActivityRows'
import type { YouPickable } from '@/frontend/features/you/schemas/youPickable'
import { useApp } from '@/frontend/hooks/app/useApp'
import { YouPickRow } from './YouPickRow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouPickListProps {
  items: YouPickable[]
  picked: ReadonlySet<string>
  onPick: (ids: string[]) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouPickList({ items, picked, onPick }: YouPickListProps): ReactElement {
  const { t } = useApp()
  const all = items.filter(({ isOff }) => !isOff).map(({ id }) => id)
  const isAll = picked.size === all.length
  const tap = (id: string): void =>
    onPick(picked.has(id) ? [...picked].filter((other) => other !== id) : [...picked, id])
  return (
    <ActivityRows as={<div className="*:[contain-intrinsic-size:auto_62px] *:[content-visibility:auto]" />}>
      {all.length > 1 && (
        <ActivityRowFrame isPicked={isAll} onClick={() => onPick(isAll ? [] : all)}>
          <UiRowText title={t('you.pick.all')} />
        </ActivityRowFrame>
      )}
      {items.map((item) => (
        <YouPickRow key={item.id} item={item} isPicked={picked.has(item.id)} onPick={() => tap(item.id)} />
      ))}
    </ActivityRows>
  )
}
