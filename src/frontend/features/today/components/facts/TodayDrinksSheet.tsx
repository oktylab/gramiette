import type { ReactElement } from 'react'
import { UiSheet, UiPanel } from '@/frontend/components/ui'
import type { DayEntry } from '@/shared/schemas/diary/diary'
import type { TodayOpen } from '@/frontend/features/today/schemas/todayOpened'
import { todayEntryAmount } from '@/frontend/features/today/utils/todayEntryAmount'
import { TodayEntryRow } from '@/frontend/features/today/components/meals/TodayEntryRow'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayDrinksSheetProps {
  isOpen: boolean
  onClose: () => void
  entries: DayEntry[]
  onOpen: TodayOpen
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayDrinksSheet({ isOpen, onClose, entries, onOpen }: TodayDrinksSheetProps): ReactElement {
  const { t, fmt } = useApp()
  return (
    <UiSheet isOpen={isOpen} onClose={onClose} title={t('today.drinks')}>
      <UiPanel>
        {entries.map((entry) => (
          <TodayEntryRow
            key={entry.id}
            entry={entry}
            sub={todayEntryAmount(entry, t, fmt)}
            value={entry.nutrients.energy ? fmt.energyNum(entry.nutrients.energy) : null}
            onOpen={() => onOpen({ is: 'entry', entry })}
          />
        ))}
      </UiPanel>
    </UiSheet>
  )
}
