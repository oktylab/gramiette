import { type RefObject, startTransition, useEffect, useState } from 'react'
import { goToDay } from '@/features/today/goToDay'
import { useSwipeNav } from '@/page/gestures/useSwipeNav'
import { addDays } from '@/domain/days'
import { type DayPage, pagesOf, type Shown } from './pagesOf'

interface DayPages {
  pages: DayPage[]
  /** the line of days is rolled, and is so many days from the shown one: the page leans that way */
  onRoll: (by: number) => void
}

// The pages that lie beside each other in `box`. A finger pulls them along, and a day that is chosen elsewhere comes in
// from its side.
export function useDayPages(box: RefObject<HTMLElement | null>, date: string, today: string): DayPages {
  const [shown, setShown] = useState<Shown>({ here: date, leaving: null })
  if (shown.here !== date) setShown({ here: date, leaving: shown.here })
  // the days beside a new one are drawn once it moves, and never hold it up
  const [besideOf, setBesideOf] = useState<string | null>(null)
  useEffect(() => startTransition(() => setBesideOf(date)), [date])
  const onRoll = useSwipeNav(box, {
    onPrev: () => goToDay(addDays(date, -1)),
    onNext: () => goToDay(addDays(date, 1)),
    canNext: date < today,
    beside: {
      shown: date,
      onRest: () => startTransition(() => setShown((now) => (now.leaving ? { ...now, leaving: null } : now))),
    },
  })
  return { pages: pagesOf(shown, besideOf === shown.here, today), onRoll }
}
