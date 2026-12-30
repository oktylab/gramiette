import type { ReactElement } from 'react'
import { Waits } from '@/components/ui'
import { CARDS, type DayCardProps, type TodayCard } from './DayCards.const'

interface DayCardsProps extends DayCardProps {
  ids: TodayCard[]
  /** the shown day, and none beside it */
  isHere: boolean
}

// Some of the cards of one day, which know by themselves what was on it.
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
