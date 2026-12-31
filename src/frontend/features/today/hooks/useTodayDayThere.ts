import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { daysFrom } from '@/frontend/features/today/utils/todayShownDay'
import { activityQueries } from '@/frontend/queries/activityQueries'
import { diaryQueries } from '@/frontend/queries/diaryQueries'
import { energyQueries } from '@/frontend/queries/energyQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useTodayDayThere(date: string): string {
  const [there, setThere] = useState(date)
  const { isPending: isDayComing } = useQuery(diaryQueries.day(date))
  const { isPending: isPlanComing } = useQuery(energyQueries.targets(date))
  const { isPending: isDoneComing } = useQuery(activityQueries.list(daysFrom(date)))
  const isComing = isDayComing || isPlanComing || isDoneComing
  if (!isComing && there !== date) setThere(date)
  return isComing ? there : date
}
