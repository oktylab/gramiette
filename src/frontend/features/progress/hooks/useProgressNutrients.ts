import { useSuspenseQuery } from '@tanstack/react-query'
import type { NutrientReport } from '@/shared/schemas/nutrients/nutrients'
import type { ProgressSpan } from '@/frontend/features/progress/utils/range/progressRange'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { nutrientQueries } from '@/frontend/queries/nutrientQueries'
import { useDeferredValue } from 'react'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useProgressNutrients(days: ProgressSpan): NutrientReport {
  const from = useDeferredValue(days.from)
  const to = useDeferredValue(days.to)
  return useSuspenseQuery(nutrientQueries.report({ from, to, date: clockCalendar.localISO() })).data
}
