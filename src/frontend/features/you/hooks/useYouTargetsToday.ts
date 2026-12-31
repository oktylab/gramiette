import { useSuspenseQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import type { DayTargets } from '@/shared/schemas/energy/targets'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { energyQueries } from '@/frontend/queries/energyQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useYouTargetsToday(): DayTargets {
  const date = useMemo(() => clockCalendar.localISO(), [])
  return useSuspenseQuery(energyQueries.targets(date)).data
}
