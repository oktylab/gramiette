import type { ReactElement } from 'react'
import type { Open } from '@/features/today/opened'
import { DayActivities } from './DayActivities'
import { DayWeight } from './DayWeight'

// What a day has beside its food. The card is there on every day, so that nothing under it moves.
export function DayFacts({ date, onOpen }: { date: string; onOpen: Open }): ReactElement {
  return (
    <div className="card today-facts">
      <DayWeight date={date} onOpen={onOpen} />
      <DayActivities date={date} onOpen={onOpen} />
    </div>
  )
}
