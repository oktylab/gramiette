import { useSuspenseQueries } from '@tanstack/react-query'
import { addDays } from '@/shared/utils/days'
import { useProgressReadyEnergy } from '@/frontend/features/progress/hooks/useProgressReadyEnergy'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import {
  chosenOf,
  type ProgressRange,
  type ProgressRangeFacts,
  rangesFor,
  type ProgressSpan,
  rangeSpanOf,
  wayAhead,
} from '@/frontend/features/progress/utils/range/progressRange'
import { useProgressWanted } from './useProgressWanted'
import { diaryQueries } from '@/frontend/queries/diaryQueries'
import { energyQueries } from '@/frontend/queries/energyQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ChosenRange {
  range: ProgressRange
  offered: ProgressRange[]
  facts: ProgressRangeFacts
  choose: (range: ProgressRange) => void
  chooseDates: (dates: ProgressSpan) => void
  days: ProgressSpan
  finished: ProgressSpan
  hasFood: boolean
  shownOf: (range: ProgressRange) => ProgressSpan
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useProgressRange(): ChosenRange {
  const { wanted, choose, own, chooseDates } = useProgressWanted()
  const [{ data: start }, { data: goal }] = useSuspenseQueries({
    queries: [diaryQueries.start(), energyQueries.goals()],
  })
  const energy = useProgressReadyEnergy()
  const today = clockCalendar.localISO()
  const [first = null] = [start.food, start.weight].filter((day) => day !== null).sort()
  const facts = { today, first, goalFrom: goal.current?.startedOn ?? null }
  const offered = rangesFor(facts)
  const range = chosenOf(wanted, offered)
  const arrival = energy && wayAhead(energy.forecast).date
  const yesterday = addDays(today, -1)
  const upTo = (one: ProgressRange, end: string): ProgressSpan => rangeSpanOf(one, facts, own, end)
  return {
    range,
    offered,
    facts,
    choose,
    chooseDates,
    days: upTo(range, today),
    finished: upTo(range, yesterday),
    hasFood: !!start.food && start.food <= yesterday,
    shownOf: (one) => {
      const span = upTo(one, today)
      return one === 'goal' && arrival ? { ...span, to: arrival } : span
    },
  }
}
