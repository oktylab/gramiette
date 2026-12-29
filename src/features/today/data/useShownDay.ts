import { addDays } from '@/domain/days'
import { type ShownDay, useDay } from './useDay'
import { useDayThere } from './useDayThere'
import { useHealthCopy } from './useHealthCopy'

interface Shown {
  /** the day whose cards are drawn: the one before, until everything of `date` has come */
  there: string
  shown: ShownDay
}

// The day on the screen. Health Connect gets it and the one before it.
export function useShownDay(date: string): Shown {
  const there = useDayThere(date)
  const shown = useDay(there)
  const { day: before } = useDay(shown.day ? addDays(there, -1) : null)
  useHealthCopy(shown.day)
  useHealthCopy(before)
  return { there, shown }
}
