import { BODY_HISTORY } from '@/frontend/config/body'
import type { Sent } from '@/shared/core/endpoint'
import type { readings } from '@/shared/schemas/body/readings'
import { addDays } from '@/shared/utils/days'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const bodyWeightsAsked = (today: string): Sent<typeof readings.list>['query'] => ({
  from: addDays(today, -BODY_HISTORY.daysBack),
  to: today,
  kind: 'weight',
})
