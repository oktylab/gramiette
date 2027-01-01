import { useSuspenseQuery } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { useBodyWeights } from '@/frontend/hooks/body/useBodyWeights'
import { useProgressReadyEnergy } from '@/frontend/features/progress/hooks/useProgressReadyEnergy'
import { useProgressRange } from '@/frontend/features/progress/hooks/useProgressRange'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import type { ProgressWeightFacts } from '@/frontend/features/progress/utils/body/progressChangeFact'
import { ProgressFirstWeightCard } from './ProgressFirstWeightCard'
import { ProgressWeightHistoryCard } from './ProgressWeightHistoryCard'
import { energyQueries } from '@/frontend/queries/energyQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressWeightCardProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressWeightCard(_props: ProgressWeightCardProps): ReactElement {
  const { days, range } = useProgressRange()
  const today = clockCalendar.localISO()
  const { items } = useBodyWeights()
  const energy = useProgressReadyEnergy()
  const goal = useSuspenseQuery(energyQueries.goals()).data.current
  const [first, ...rest] = items
  if (!first) return <ProgressFirstWeightCard />
  const facts: ProgressWeightFacts = { items: [first, ...rest], energy, goal, today }
  return <ProgressWeightHistoryCard facts={facts} days={days} hasGoal={range === 'goal'} />
}
