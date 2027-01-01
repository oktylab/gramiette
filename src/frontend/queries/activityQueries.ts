import { queryOptions } from '@tanstack/react-query'
import type { Sent } from '@/shared/core/endpoint'
import { activities } from '@/shared/schemas/activity/activities'
import { recordings } from '@/shared/schemas/activity/recordings'
import { ask } from '@/frontend/services/api/apiRequest'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const activityQueries = {
  list: (span: Sent<typeof activities.list>['query']) =>
    queryOptions({ queryKey: ['activities', 'list', span], queryFn: () => ask(activities.list, { query: span }) }),
  times: () => queryOptions({ queryKey: ['activities', 'times'], queryFn: () => ask(activities.times, {}) }),
  going: () => queryOptions({ queryKey: ['activities', 'going'], queryFn: () => ask(activities.going, {}) }),
  get: (id: string) =>
    queryOptions({ queryKey: ['activities', 'get', id], queryFn: () => ask(activities.get, { params: { id } }) }),
  headings: (id: string) =>
    queryOptions({
      queryKey: ['recordings', 'headings', id],
      queryFn: () => ask(recordings.headings, { params: { id } }),
    }),
}
