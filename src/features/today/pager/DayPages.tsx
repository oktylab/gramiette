import type { ReactElement } from 'react'
import type { TodayCard } from '@/config/todayLayout'
import type { Open } from '@/features/today/opened'
import { DayCards } from './DayCards'
import type { DayPage } from './pagesOf'

interface DayPagesProps {
  pages: DayPage[]
  ids: TodayCard[]
  today: string
  onOpen: Open
}

// The same cards of the shown day and of the ones beside it. A day keeps its page when it becomes the shown one, so that
// nothing of it is drawn again.
export function DayPages({ pages, ids, today, onOpen }: DayPagesProps): ReactElement {
  return (
    <div className="day-pages">
      {pages.map(({ date, place }) => (
        <div key={date} className={`day-page ${place}`} inert={place !== 'here'}>
          <DayCards ids={ids} date={date} today={today} onOpen={onOpen} />
        </div>
      ))}
    </div>
  )
}
