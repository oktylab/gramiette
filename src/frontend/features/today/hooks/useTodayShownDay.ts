import { useQuery } from '@tanstack/react-query'
import type { DiaryDay } from '@/shared/schemas/diary/diary'
import type { MacroTargets } from '@/shared/schemas/energy/targets'
import { addDays } from '@/shared/utils/days'
import { useTodayDayThere } from './useTodayDayThere'
import { useTodayHealthCopy } from './useTodayHealthCopy'
import { diaryQueries } from '@/frontend/queries/diaryQueries'
import { energyQueries } from '@/frontend/queries/energyQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ShownDay {
  there: string
  isWaiting: boolean
  day: DiaryDay | undefined
  goals: MacroTargets | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useTodayShownDay(date: string): ShownDay {
  const { there, isWaiting } = useTodayDayThere(date)
  const { data: day } = useQuery(diaryQueries.day(there))
  const { data: goals } = useQuery(energyQueries.targets(there))
  const before = addDays(there, -1)
  useQuery({ ...energyQueries.targets(before), enabled: !!day })
  useTodayHealthCopy(day)
  useTodayHealthCopy(useQuery({ ...diaryQueries.day(before), enabled: !!day }).data)
  return { there, isWaiting, day, goals: goals?.current ?? null }
}
