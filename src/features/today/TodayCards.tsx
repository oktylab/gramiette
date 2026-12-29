import { type ReactElement, type ReactNode, useRef } from 'react'
import { useApp } from '@/page/app/useApp'
import { useWide } from '@/page/app/useWide'
import { columnsOf } from './columnsOf'
import type { Open } from './opened'
import { StatusLine } from './overview/StatusLine'
import { DayPages } from './pager/DayPages'
import { useDayPages } from './pager/useDayPages'

interface TodayCardsProps {
  date: string
  today: string
  onOpen: Open
  /** under the overview, wherever that stands; it stays while the cards over and under it move */
  days: ReactNode
}

export function TodayCards({ date, today, onOpen, days }: TodayCardsProps): ReactElement {
  const { user } = useApp()
  const box = useRef<HTMLDivElement>(null)
  const pages = useDayPages(box, date, today)
  const columns = columnsOf(user.settings.today, useWide())
  return (
    <div ref={box} className="today">
      {columns.map((ids, i) => {
        const under = ids.indexOf('overview') + 1
        return (
          <div key={i}>
            {under > 0 && (
              <>
                <StatusLine today={today} />
                <DayPages pages={pages} ids={ids.slice(0, under)} today={today} onOpen={onOpen} />
                {days}
              </>
            )}
            <DayPages pages={pages} ids={ids.slice(under)} today={today} onOpen={onOpen} />
          </div>
        )
      })}
    </div>
  )
}
