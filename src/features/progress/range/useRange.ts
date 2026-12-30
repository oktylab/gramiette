import { goals } from '@/contracts/goals'
import { history } from '@/contracts/history'
import { addDays } from '@/domain/days'
import { useReadyEnergy } from '@/features/progress/energy/useReadyEnergy'
import { useData } from '@/page/api/useData'
import { localISO } from '@/page/format/days'
import { chosenOf, type Range, type RangeFacts, rangesFor, type Span, spanOf, wayAhead } from './range'
import { useWanted } from './useWanted'

interface ChosenRange {
  range: Range
  offered: Range[]
  facts: RangeFacts
  choose: (range: Range) => void
  chooseDates: (dates: Span) => void
  days: Span
  finished: Span
  hasFood: boolean
  shownOf: (range: Range) => Span
}

export function useRange(): ChosenRange {
  const { wanted, choose, own, chooseDates } = useWanted()
  const start = useData(history.start, {})
  const goal = useData(goals.list, {})
  const energy = useReadyEnergy()
  const today = localISO()
  const [first = null] = [start.food, start.weight].filter((day) => day !== null).sort()
  const facts = { today, first, goalFrom: goal.current?.startedOn ?? null }
  const offered = rangesFor(facts)
  const range = chosenOf(wanted, offered)
  const arrival = energy && wayAhead(energy.forecast).date
  const yesterday = addDays(today, -1)
  const upTo = (one: Range, end: string): Span => spanOf(one, facts, own, end)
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
