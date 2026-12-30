import { Fragment, type ReactElement, type ReactNode } from 'react'
import { useDay } from '@/features/today/data/useDay'
import { DayFacts } from '@/features/today/day/DayFacts'
import { DayNote } from '@/features/today/day/DayNote'
import { Meals } from '@/features/today/meals/Meals'
import type { Open } from '@/features/today/opened'
import { DayOverview } from '@/features/today/overview/DayOverview'
import { Drinks } from '@/features/today/water/Drinks'

export type TodayCard = 'overview' | 'facts' | 'meals' | 'note'

interface DayCardsProps {
  ids: TodayCard[]
  date: string
  onOpen: Open
}

// Some of the cards of one day, which know by themselves what was on it.
export function DayCards({ ids, date, onOpen }: DayCardsProps): ReactElement {
  const shown = useDay(date)
  const { day, goals, error } = shown
  const targets = goals?.current
  const cards: Record<TodayCard, ReactNode> = {
    overview: <DayOverview date={date} shown={shown} onOpen={onOpen} />,
    facts: (
      <DayFacts date={date} onOpen={onOpen}>
        <Drinks date={date} drinks={day?.drinks} goal={targets?.water} onOpen={onOpen} />
      </DayFacts>
    ),
    meals: (day ?? !error) && <Meals day={day} onOpen={onOpen} />,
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
