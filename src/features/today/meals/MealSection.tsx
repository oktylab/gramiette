import type { ReactElement } from 'react'
import type { Meal, Open } from '@/features/today/day/opened'
import { useApp } from '@/page/app/useApp'
import { entryAmount } from './entryAmount'
import { EntryKcal } from './EntryKcal'
import { EntryRow } from './EntryRow'
import { MealHead } from './MealHead'

interface MealSectionProps {
  date: string
  meal: Meal
  onOpen: Open
}

export function MealSection({ date, meal, onOpen }: MealSectionProps): ReactElement {
  const { t, fmt, user } = useApp()
  const { id, name, entries } = meal
  const isGone = !user.settings.mealSlots.some((slot) => slot.id === id)
  return (
    <div className="meal" role="group" aria-label={name} data-meal={id} data-closed={isGone || undefined}>
      <MealHead date={date} meal={meal} onOpen={onOpen} />
      {entries.map((entry) => (
        <EntryRow
          key={entry.id}
          entry={entry}
          sub={[entryAmount(entry, t, fmt), entry.brand].filter(Boolean).join(', ')}
          value={<EntryKcal entry={entry} />}
          onOpen={() => onOpen({ is: 'entry', entry })}
        />
      ))}
    </div>
  )
}
