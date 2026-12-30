import type { ReactElement } from 'react'
import { SheetFoot } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { FoundItem } from './FoundItem'
import { FoundRow } from './FoundRow'
import { PickAll } from './PickAll'

interface FoundListProps {
  items: FoundItem[]
  picked: ReadonlySet<string>
  onPick: (ids: string[]) => void
  onAdd: () => void
}

// All that is in the file. A tap takes one out, or in again.
export function FoundList({ items, picked, onPick, onAdd }: FoundListProps): ReactElement {
  const { t, fmt } = useApp()
  const tap = (id: string): void =>
    onPick(picked.has(id) ? [...picked].filter((other) => other !== id) : [...picked, id])
  return (
    <>
      <div className="act-rows found-rows">
        <PickAll items={items} picked={picked} onPick={onPick} />
        {items.map((item) => (
          <FoundRow key={item.id} item={item} isPicked={picked.has(item.id)} onPick={() => tap(item.id)} />
        ))}
      </div>
      {items.some(({ is }) => is === 'new') && (
        <SheetFoot
          label={picked.size ? t('you.import.go', { n: fmt.num(picked.size) }) : t('you.import')}
          isOff={!picked.size}
          onGo={onAdd}
        />
      )}
    </>
  )
}
