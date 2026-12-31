import type { ReactElement } from 'react'
import type { TodayMeal, TodayOpen } from '@/frontend/features/today/schemas/todayOpened'
import { useApp } from '@/frontend/hooks/app/useApp'
import { todayEntryAmount } from '@/frontend/features/today/utils/todayEntryAmount'
import { TodayEntryKcal } from './TodayEntryKcal'
import { TodayEntryRow } from './TodayEntryRow'
import { TodayMealHead } from './TodayMealHead'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayMealSectionProps {
  date: string
  meal: TodayMeal
  onOpen: TodayOpen
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayMealSection({ date, meal, onOpen }: TodayMealSectionProps): ReactElement {
  const { t, fmt, user } = useApp()
  const { id, name, entries } = meal
  const isGone = !user.settings.mealSlots.some((slot) => slot.id === id)
  return (
    <div
      className="group/meal relative py-8 before:absolute before:inset-x-edge before:top-0 before:h-1 before:bg-hairline group-data-carrying/carry:before:translate-y-(--by,0px) group-data-carrying/carry:before:move-room first:before:hidden"
      role="group"
      aria-label={name}
      data-meal={id}
      data-closed={isGone || undefined}
    >
      <TodayMealHead date={date} meal={meal} onOpen={onOpen} />
      {entries.map((entry) => (
        <TodayEntryRow
          key={entry.id}
          entry={entry}
          sub={[todayEntryAmount(entry, t, fmt), entry.brand].filter(Boolean).join(', ')}
          value={<TodayEntryKcal entry={entry} />}
          onOpen={() => onOpen({ is: 'entry', entry })}
        />
      ))}
    </div>
  )
}
