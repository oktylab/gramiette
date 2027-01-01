import { useQuery } from '@tanstack/react-query'
import type { DriCode } from '@/shared/enums/nutrients'
import { useApp } from '@/frontend/hooks/app/useApp'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { helpingFoods } from '@/frontend/features/progress/utils/nutrients/progressNutrientWords'
import { nutrientQueries } from '@/frontend/queries/nutrientQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressHelpingFoodsProps {
  code: DriCode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressHelpingFoods({ code }: ProgressHelpingFoodsProps): string {
  const { user } = useApp()
  const { data } = useQuery(nutrientQueries.sources(code, { per: '100g', date: clockCalendar.localISO() }))
  return (data && helpingFoods(data, user.locale)) || '\u00a0'
}
