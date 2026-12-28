import { Fragment, type ReactElement, type ReactNode } from 'react'
import type { TodayCard } from '@/config/todayLayout'
import type { DiaryDay } from '@/contracts/diary'
import { useApp } from '@/page/app/useApp'
import { useWide } from '@/page/app/useWide'
import { columnsOf } from './columnsOf'
import { DayNote } from './DayNote'
import { Drinks } from './Drinks'
import { Fits } from './Fits'
import { Meals } from './Meals'
import type { Open } from './opened'
import { OverviewCard } from './OverviewCard'
import { SupplementsDue } from './SupplementsDue'
import type { ShownDay } from './useDay'
import { WeekStrip } from './WeekStrip'

interface Props {
  date: string
  today: string
  shown: ShownDay
  before: DiaryDay | undefined
  onGo: (date: string) => void
  onOpen: Open
}

export function TodayCards({ date, today, shown, before, onGo, onOpen }: Props): ReactElement {
  const { user } = useApp()
  const columns = columnsOf(user.settings.today, useWide())
  const { day, goals, supplements, error } = shown
  const targets = goals?.current
  const cards: Record<TodayCard, ReactNode> = {
    week: <WeekStrip date={date} today={today} onPick={onGo} />,
    overview: <OverviewCard date={date} today={today} shown={shown} onGo={onGo} onOpen={onOpen} />,
    meals: (day ?? !error) && <Meals day={day} before={before} energy={targets?.energy} onOpen={onOpen} />,
    fits: date === today && day && targets && <Fits date={date} totals={day.totals.combined} targets={targets} />,
    supplements: supplements && <SupplementsDue key={date} date={date} items={supplements} />,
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
