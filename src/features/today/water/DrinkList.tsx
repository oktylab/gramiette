import type { ReactElement } from 'react'
import { Sheet } from '@/components/ui'
import type { DayEntry } from '@/contracts/diary'
import { useApp } from '@/page/app/useApp'
import { entryAmount } from '@/features/today/meals/entryAmount'
import { EntryRow } from '@/features/today/meals/EntryRow'
import type { Open } from '@/features/today/opened'

interface DrinkListProps {
  isOpen: boolean
  onClose: () => void
  entries: DayEntry[]
  onOpen: Open
}

export function DrinkList({ isOpen, onClose, entries, onOpen }: DrinkListProps): ReactElement {
  const { t, fmt } = useApp()
  return (
    <Sheet open={isOpen} onClose={onClose} title={t('today.drinks')}>
      <div className="sect-b meals">
        {entries.map((entry) => (
          <EntryRow
            key={entry.id}
            entry={entry}
            sub={entryAmount(entry, t, fmt)}
            value={entry.nutrients.energy ? fmt.energyNum(entry.nutrients.energy) : null}
            onOpen={() => onOpen({ is: 'entry', entry })}
          />
        ))}
      </div>
    </Sheet>
  )
}
