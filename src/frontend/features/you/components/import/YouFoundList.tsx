import type { ReactElement } from 'react'
import { UiSheetFoot } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { YouFoundItem } from '@/frontend/features/you/services/youFoundItem'
import { YouFoundRow } from './YouFoundRow'
import { YouPickAllRow } from './YouPickAllRow'
import { ActivityRows } from '@/frontend/components/activity/ActivityRows'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouFoundListProps {
  items: YouFoundItem[]
  picked: ReadonlySet<string>
  onPick: (ids: string[]) => void
  onAdd: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouFoundList({ items, picked, onPick, onAdd }: YouFoundListProps): ReactElement {
  const { t, fmt } = useApp()
  const tap = (id: string): void =>
    onPick(picked.has(id) ? [...picked].filter((other) => other !== id) : [...picked, id])
  return (
    <>
      <ActivityRows as={<div className="*:[contain-intrinsic-size:auto_62px] *:[content-visibility:auto]" />}>
        <YouPickAllRow items={items} picked={picked} onPick={onPick} />
        {items.map((item) => (
          <YouFoundRow key={item.id} item={item} isPicked={picked.has(item.id)} onPick={() => tap(item.id)} />
        ))}
      </ActivityRows>
      {items.some(({ is }) => is === 'new') && (
        <UiSheetFoot
          label={picked.size ? t('you.import.go', { n: fmt.num(picked.size) }) : t('you.import')}
          isOff={!picked.size}
          onGo={onAdd}
        />
      )}
    </>
  )
}
