import { queryOptions } from '@tanstack/react-query'
import type { Sent } from '@/shared/core/endpoint'
import { activities } from '@/shared/schemas/activity/activities'
import { ask } from '@/frontend/services/api/apiRequest'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const activityQueries = {
  list: (span: Sent<typeof activities.list>['query']) =>
    queryOptions({ queryKey: ['activities', 'list', span], queryFn: () => ask(activities.list, { query: span }) }),
  going: () => queryOptions({ queryKey: ['activities', 'going'], queryFn: () => ask(activities.going, {}) }),
  get: (id: string) =>
    queryOptions({ queryKey: ['activities', 'get', id], queryFn: () => ask(activities.get, { params: { id } }) }),
}
