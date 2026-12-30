import type { ReactElement } from 'react'
import type { Open } from '@/features/today/day/opened'
import { DayCards, type TodayCard } from './DayCards'
import type { DayPage } from './pagesOf'

interface DayPagesProps {
  pages: DayPage[]
  ids: TodayCard[]
  onOpen: Open
}

export function DayPages({ pages, ids, onOpen }: DayPagesProps): ReactElement {
  return (
    <div className="day-pages">
      {pages.map(({ date, place }) => (
        <div key={date} className={`day-page ${place}`} inert={place !== 'here'}>
          <DayCards ids={ids} date={date} isHere={place === 'here'} onOpen={onOpen} />
        </div>
      ))}
    </div>
  )
}
