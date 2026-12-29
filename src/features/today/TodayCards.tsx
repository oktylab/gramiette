import { Fragment, type ReactElement, type ReactNode } from 'react'
import type { TodayCard } from '@/config/todayLayout'
import { useApp } from '@/page/app/useApp'
import { useWide } from '@/page/app/useWide'
import { columnsOf } from './columnsOf'
import { DayActivities } from './day/DayActivities'
import { DayNote } from './day/DayNote'
import { Drinks } from './water/Drinks'
import { Fits } from './fits/Fits'
import { Meals } from './meals/Meals'
import type { Open } from './opened'
import { OverviewCard } from './overview/OverviewCard'
import type { ShownDay } from './data/useDay'

interface TodayCardsProps {
  date: string
  today: string
  shown: ShownDay
  onGo: (date: string) => void
  onOpen: Open
  /** under the overview, wherever that stands */
  days: ReactNode
}

export function TodayCards({ date, today, shown, onGo, onOpen, days }: TodayCardsProps): ReactElement {
  const { user } = useApp()
  const columns = columnsOf(user.settings.today, useWide())
  const { day, goals, error } = shown
  const targets = goals?.current
  const cards: Record<TodayCard, ReactNode> = {
    overview: (
      <>
        <OverviewCard date={date} today={today} shown={shown} onGo={onGo} onOpen={onOpen} />
        {days}
      </>
    ),
    activities: <DayActivities date={date} onOpen={onOpen} />,
    meals: (day ?? !error) && <Meals day={day} onOpen={onOpen} />,
    fits: date === today && day && targets && <Fits date={date} totals={day.totals} targets={targets} />,
    drinks: <Drinks date={date} drinks={day?.drinks} goal={targets?.water} onOpen={onOpen} />,
    note: day?.day.note && <DayNote note={day.day.note} onOpen={() => onOpen({ is: 'day' })} />,
  }
  return (
    <div className="today">
      {columns.map((ids, i) => (
        <div key={i}>
          {ids.map((id) => (
            <Fragment key={id}>{cards[id]}</Fragment>
          ))}
        </div>
      ))}
    </div>
  )
}
