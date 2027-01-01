import type { ReactElement } from 'react'
import type { TodayOpen, TodayCard } from '@/frontend/features/today/schemas/todayOpened'
import type { TodayDayPage } from '@/frontend/features/today/utils/todayPages'
import { TodayDayCards } from './TodayDayCards'
import { TODAY_PAGE_LOOKS } from '@/frontend/features/today/config/today'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayDayPagesProps {
  pages: TodayDayPage[]
  ids: TodayCard[]
  isWaiting: boolean
  onOpen: TodayOpen
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayDayPages({ pages, ids, isWaiting, onOpen }: TodayDayPagesProps): ReactElement {
  return (
    <div className="relative not-last:mb-group" data-day-pages="">
      {pages.map(({ date, place }) => (
        <div key={date} className={TODAY_PAGE_LOOKS[place]} inert={place !== 'here'}>
          <TodayDayCards ids={ids} date={date} isWaiting={isWaiting && place === 'here'} onOpen={onOpen} />
        </div>
      ))}
    </div>
  )
}
