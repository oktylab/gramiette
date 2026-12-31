import { Fragment, type ReactElement } from 'react'
import { NutrientDayPlate } from '@/frontend/components/nutrients/NutrientDayPlate'
import { UiAnswer, UiLater, UiWaitRows, UiWaiting } from '@/frontend/components/ui'
import { TodayNoteCard } from '@/frontend/features/today/components/day/TodayNoteCard'
import { TodayDayFacts } from '@/frontend/features/today/components/facts/TodayDayFacts'
import { TodayMeals } from '@/frontend/features/today/components/meals/TodayMeals'
import { TodayDayOverview } from '@/frontend/features/today/components/overview/TodayDayOverview'
import type { TodayDayCardProps, TodayCard } from '@/frontend/features/today/schemas/todayOpened'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayDayCardsProps extends TodayDayCardProps {
  ids: TodayCard[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayDayCards({ ids, ...day }: TodayDayCardsProps): ReactElement {
  const overviewWaits = (
    <UiAnswer>
      <NutrientDayPlate />
    </UiAnswer>
  )
  const cards: Record<TodayCard, ReactElement> = {
    overview: (
      <UiWaiting fallback={overviewWaits}>
        <TodayDayOverview {...day} />
      </UiWaiting>
    ),
    meals: (
      <UiWaiting>
        <TodayMeals {...day} />
      </UiWaiting>
    ),
    facts: (
      <UiWaiting fallback={<UiWaitRows count={3} />}>
        <TodayDayFacts {...day} />
      </UiWaiting>
    ),
    note: (
      <UiLater>
        <TodayNoteCard {...day} />
      </UiLater>
    ),
  }
  return (
    <>
      {ids.map((id) => (
        <Fragment key={id}>{cards[id]}</Fragment>
      ))}
    </>
  )
}
