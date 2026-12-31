import { type RefObject, startTransition, useEffect, useState } from 'react'
import { addDays } from '@/shared/utils/days'
import { useUiSwipeNav } from '@/frontend/hooks/ui/useUiSwipeNav'
import { todayGoToDay } from '@/frontend/features/today/services/todayGoToDay'
import { type TodayDayPage, type TodayShownPages, todayPages } from '@/frontend/features/today/utils/todayPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayTurning {
  pages: TodayDayPage[]
  onRoll: (by: number) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useTodayDayPages(box: RefObject<HTMLElement | null>, date: string, today: string): TodayTurning {
  const [shown, setShown] = useState<TodayShownPages>({ here: date, leaving: null })
  if (shown.here !== date) setShown({ here: date, leaving: shown.here })
  const [besideOf, setBesideOf] = useState<string | null>(null)
  useEffect(() => startTransition(() => setBesideOf(date)), [date])
  const onRoll = useUiSwipeNav(box, {
    onPrev: () => todayGoToDay(addDays(date, -1)),
    onNext: () => todayGoToDay(addDays(date, 1)),
    canNext: date < today,
    beside: {
      shown: date,
      onRest: () => startTransition(() => setShown((now) => (now.leaving ? { ...now, leaving: null } : now))),
    },
  })
  return { pages: todayPages(shown, besideOf === shown.here, today), onRoll }
}
