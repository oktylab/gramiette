import { Fragment, type ReactElement } from 'react'
import { NutrientDayPlate } from '@/frontend/components/nutrients/NutrientDayPlate'
import { UiAnswer, UiLater, UiWaiting } from '@/frontend/components/ui'
import { TodayNoteCard } from '@/frontend/features/today/components/day/TodayNoteCard'
import { TodayDayFacts } from '@/frontend/features/today/components/facts/TodayDayFacts'
import { TodayFactsWaiting } from '@/frontend/features/today/components/facts/TodayFactsWaiting'
import { TodayMeals } from '@/frontend/features/today/components/meals/TodayMeals'
import { TodayMealsWaiting } from '@/frontend/features/today/components/meals/TodayMealsWaiting'
import { TodayDayOverview } from '@/frontend/features/today/components/overview/TodayDayOverview'
import type { TodayDayCardProps, TodayCard } from '@/frontend/features/today/schemas/todayOpened'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayDayCardsProps extends TodayDayCardProps {
  ids: TodayCard[]
  isWaiting: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayDayCards({ ids, isWaiting, ...day }: TodayDayCardsProps): ReactElement {
  const grey: Record<TodayCard, ReactElement | null> = {
    overview: (
      <UiAnswer>
        <NutrientDayPlate />
      </UiAnswer>
    ),
    meals: <TodayMealsWaiting />,
    facts: <TodayFactsWaiting date={day.date} />,
    note: null,
  }
  const filled: Record<TodayCard, ReactElement> = {
    overview: (
      <UiWaiting fallback={grey.overview}>
        <TodayDayOverview {...day} />
      </UiWaiting>
    ),
    meals: (
      <UiWaiting fallback={grey.meals}>
        <TodayMeals {...day} />
      </UiWaiting>
    ),
    facts: (
      <UiWaiting fallback={grey.facts}>
        <TodayDayFacts {...day} />
      </UiWaiting>
    ),
    note: (
      <UiLater>
        <TodayNoteCard {...day} />
      </UiLater>
    ),
  }
  const cards = isWaiting ? grey : filled
  return (
    <>
      {ids.map((id) => (
        <Fragment key={id}>{cards[id]}</Fragment>
      ))}
    </>
  )
}
