import { queryOptions } from '@tanstack/react-query'
import type { Sent } from '@/shared/core/endpoint'
import { readings } from '@/shared/schemas/body/readings'
import { ask } from '@/frontend/services/api/apiRequest'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const bodyQueries = {
  readings: (asked: Sent<typeof readings.list>['query']) =>
    queryOptions({ queryKey: ['readings', 'list', asked], queryFn: () => ask(readings.list, { query: asked }) }),
}
