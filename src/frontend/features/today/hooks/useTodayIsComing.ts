import { useQuery } from '@tanstack/react-query'
import { addDays } from '@/shared/utils/days'
import { TODAY_WEEK } from '@/frontend/features/today/config/today'
import { useApp } from '@/frontend/hooks/app/useApp'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { daysFrom } from '@/frontend/features/today/utils/todayShownDay'
import { activityQueries } from '@/frontend/queries/activityQueries'
import { bodyQueries } from '@/frontend/queries/bodyQueries'
import { diaryQueries } from '@/frontend/queries/diaryQueries'
import { energyQueries } from '@/frontend/queries/energyQueries'
import { bodyWeightsAsked } from '@/frontend/utils/body/bodyWeightsAsked'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayIsComing {
  isDay: boolean
  isRest: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useTodayIsComing(date: string): TodayIsComing {
  const { fmt } = useApp()
  const weekWith = (day: string): ReturnType<typeof diaryQueries.rings> =>
    diaryQueries.rings(daysFrom(fmt.weekOf(day), 7))
  const { isPending: isDayComing } = useQuery(diaryQueries.day(date))
  const { isPending: isPlanComing } = useQuery(energyQueries.targets(date))
  const { isPending: isDoneComing } = useQuery(activityQueries.list(daysFrom(date)))
  const { isPending: isWeekComing } = useQuery(weekWith(addDays(date, -TODAY_WEEK.half)))
  const { isPending: isNextComing } = useQuery(weekWith(addDays(date, TODAY_WEEK.half)))
  useQuery(bodyQueries.readings(bodyWeightsAsked(clockCalendar.localISO())))
  return {
    isDay: isDayComing || isPlanComing || isDoneComing,
    isRest: isWeekComing || isNextComing,
  }
}
