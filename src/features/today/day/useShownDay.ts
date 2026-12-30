import { useEffect, useState } from 'react'
import { activities } from '@/contracts/activities'
import { diary, type DiaryDay } from '@/contracts/diary'
import { type DayTargets, targets } from '@/contracts/targets'
import { addDays } from '@/domain/days'
// eslint-disable-next-line no-restricted-imports -- the whole day changes at once, not card by card
import { useIsComing } from '@/page/api/cache/useIsComing'
import { useLater } from '@/page/api/useLater'
import { syncDayToHealth } from '@/page/native/health/health'
import { doneOn } from './shownDay'

interface ShownDay {
  day: DiaryDay | undefined
  goals: DayTargets | undefined
}

interface Shown {
  there: string
  shown: ShownDay
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useDay(date: string | null): ShownDay {
  const day = useLater(diary.day, date ? { params: { date } } : null)
  const goals = useLater(targets.get, date ? { query: { date } } : null)
  return { day, goals }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useDayThere(date: string): string {
  const [there, setThere] = useState(date)
  const day = useIsComing(diary.day, { params: { date } })
  const goals = useIsComing(targets.get, { query: { date } })
  const done = useIsComing(activities.list, doneOn(date))
  const isComing = day || goals || done
  if (!isComing && there !== date) setThere(date)
  return isComing ? there : date
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useHealthCopy(day: DiaryDay | undefined): void {
  useEffect(() => {
    if (day) void syncDayToHealth(day)
  }, [day])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useShownDay(date: string): Shown {
  const there = useDayThere(date)
  const shown = useDay(there)
  const { day: before } = useDay(shown.day ? addDays(there, -1) : null)
  useHealthCopy(shown.day)
  useHealthCopy(before)
  return { there, shown }
}
