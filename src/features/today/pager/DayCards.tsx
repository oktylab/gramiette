import type { ComponentType, ReactElement } from 'react'
import { Waits } from '@/components/ui'
import type { DayCardProps } from '@/features/today/day/opened'
import { DayFacts } from '@/features/today/facts/DayFacts'
import { Meals } from '@/features/today/meals/Meals'
import { DayNote } from '@/features/today/note/DayNote'
import { DayOverview } from '@/features/today/overview/DayOverview'

const CARDS = {
  overview: DayOverview,
  meals: Meals,
  facts: DayFacts,
  note: DayNote,
} satisfies Record<string, ComponentType<DayCardProps>>

interface DayCardsProps extends DayCardProps {
  ids: TodayCard[]
  isHere: boolean
}

export function DayCards({ ids, isHere, ...day }: DayCardsProps): ReactElement {
  return (
    <>
      {ids.map((id) => {
        const Card = CARDS[id]
        return (
          <Waits key={id} name={`today.${id}`} isCopy={!isHere}>
            <Card {...day} />
          </Waits>
        )
      })}
    </>
  )
}

export type TodayCard = keyof typeof CARDS
