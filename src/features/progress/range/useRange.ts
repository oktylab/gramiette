import { goals } from '@/contracts/goals'
import { history } from '@/contracts/history'
import { addDays } from '@/domain/days'
import { useReadyEnergy } from '@/features/progress/useReadyEnergy'
import { useAnswer } from '@/page/api/useAnswer'
import { localISO } from '@/page/format/days'
import { useStoredChoice } from '@/page/storage/useStoredChoice'
import { useStoredText } from '@/page/storage/useStoredText'
import { chosenOf, type Range, RANGES, type RangeFacts, rangesFor, type Span, spanOf, USUAL_RANGE } from './range'

const BETWEEN = '/'

export interface ChosenRange {
  range: Range
  offered: Range[]
  facts: RangeFacts
  choose: (range: Range) => void
  chooseDates: (dates: Span) => void
  /** up to today */
  days: Span
  /** up to yesterday: today is not over yet, it would pull every average down */
  finished: Span
  /** in words of days: that of the goal goes on to the day it is reached */
  shownOf: (range: Range) => Span
}

// Chosen once, for every chart. Null until it is known what there is to choose from.
export function useRange(): ChosenRange | null {
  const [wanted, choose] = useStoredChoice('app-range', RANGES, USUAL_RANGE)
  const [dates, storeDates] = useStoredText('app-range-dates')
  const start = useAnswer(history.start, {}).data
  const goal = useAnswer(goals.list, {}).data
  const arrival = useReadyEnergy()?.forecast.date
  if (!start || !goal) return null
  const today = localISO()
  const [first = null] = [start.food, start.weight].filter((day) => day !== null).sort()
  const facts = { today, first, goalFrom: goal.current?.startedOn ?? null }
  const offered = rangesFor(facts)
  const range = chosenOf(wanted, offered)
  const [from, to] = dates?.split(BETWEEN) ?? []
  const own = from && to ? { from, to } : null
  const upTo = (one: Range, end: string): Span => spanOf(one, facts, own, end)
  return {
    range,
    offered,
    facts,
    choose,
    chooseDates: (span) => storeDates(`${span.from}${BETWEEN}${span.to}`),
    days: upTo(range, today),
    finished: upTo(range, addDays(today, -1)),
    shownOf: (one) => {
      const span = upTo(one, today)
      return one === 'goal' && arrival ? { ...span, to: arrival } : span
    },
  }
}
