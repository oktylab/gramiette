import { Fragment, type ReactElement, type ReactNode } from 'react'
import { useDay } from '@/features/today/data/useDay'
import { DayActivities } from '@/features/today/day/DayActivities'
import { DayNote } from '@/features/today/day/DayNote'
import { Fits } from '@/features/today/fits/Fits'
import { Meals } from '@/features/today/meals/Meals'
import type { Open } from '@/features/today/opened'
import { DayOverview } from '@/features/today/overview/DayOverview'
import { Drinks } from '@/features/today/water/Drinks'

export type TodayCard = 'overview' | 'activities' | 'meals' | 'fits' | 'drinks' | 'note'

interface DayCardsProps {
  ids: TodayCard[]
  date: string
  today: string
  onOpen: Open
}

// Some of the cards of one day, which know by themselves what was on it.
export function DayCards({ ids, date, today, onOpen }: DayCardsProps): ReactElement {
  const shown = useDay(date)
  const { day, goals, error } = shown
  const targets = goals?.current
  const cards: Record<TodayCard, ReactNode> = {
    overview: <DayOverview shown={shown} onOpen={onOpen} />,
    activities: <DayActivities date={date} onOpen={onOpen} />,
    meals: (day ?? !error) && <Meals day={day} onOpen={onOpen} />,
    fits: date === today && day && targets && <Fits date={date} totals={day.totals} targets={targets} />,
    drinks: <Drinks date={date} drinks={day?.drinks} goal={targets?.water} onOpen={onOpen} />,
    note: day?.day.note && <DayNote note={day.day.note} onOpen={() => onOpen({ is: 'day' })} />,
  }
  return (
    <>
      {ids.map((id) => (
        <Fragment key={id}>{cards[id]}</Fragment>
      ))}
    </>
  )
}
