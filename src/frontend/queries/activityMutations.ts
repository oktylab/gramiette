import { mutationOptions } from '@tanstack/react-query'
import {
  activities,
  type ActivityClock,
  type ActivityInput,
  type ActivityKindInput,
  type ActivityLine,
  type ActivityReopenInput,
  type ActivityStartInput,
  type GoingActivity,
} from '@/shared/schemas/activity/activities'
import type { Correction } from '@/shared/schemas/activity/activityTrack'
import { QUERY_OUTDATES } from '@/frontend/config/query/queryOutdates'
import { ask } from '@/frontend/services/api/apiRequest'
import { activityQueries } from './activityQueries'
import { mapAlongQueries } from './mapAlongQueries'
import { type RecorderGoing, recorder } from '@/frontend/services/recorder/Recorder'
import { queryIsLast } from '@/frontend/services/query/queryIsLast'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const meta = { invalidates: QUERY_OUTDATES.activities }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const activityMutations = {
  start: () => mutationOptions({ meta, mutationFn: (body: ActivityStartInput) => ask(activities.start, { body }) }),
  finish: ({ id, startedAt }: RecorderGoing) =>
    mutationOptions({
      meta,
      mutationFn: async (at: string, { client }) => {
        const along = await recorder.keep({ id, startedAt })
        client.removeQueries({ queryKey: mapAlongQueries.saved(id).queryKey })
        return ask(activities.finish, { params: { id }, body: { at, along } })
      },
    }),
  reopen: (id: string) =>
    mutationOptions({
      meta,
      mutationFn: (body: ActivityReopenInput) => ask(activities.reopen, { params: { id }, body }),
    }),
  change: (id: string) =>
    mutationOptions({
      meta,
      mutationFn: (body: ActivityKindInput) => ask(activities.change, { params: { id }, body }),
    }),
  remove: () =>
    mutationOptions({
      meta,
      mutationFn: async (id: string) => {
        const { item } = await ask(activities.get, { params: { id } })
        await ask(activities.remove, { params: { id } })
        return item
      },
      onMutate: async (id, { client }) => {
        const queryKey = ['activities', 'list'] as const
        await client.cancelQueries({ queryKey })
        const before = client.getQueriesData({ queryKey })
        client.setQueriesData<{ items: ActivityLine[] }>(
          { queryKey },
          (now) => now && { ...now, items: now.items.filter((item) => item.id !== id) },
        )
        return { before }
      },
      onError: (_error, _id, shown, { client }) => {
        for (const [queryKey, list] of shown?.before ?? []) client.setQueryData(queryKey, list)
      },
    }),
  restore: () => mutationOptions({ meta, mutationFn: (body: ActivityInput) => ask(activities.restore, { body }) }),
  discard: () => mutationOptions({ meta, mutationFn: (id: string) => ask(activities.remove, { params: { id } }) }),
  restoreGoing: () =>
    mutationOptions({ meta, mutationFn: (body: GoingActivity) => ask(activities.restoreGoing, { body }) }),
  correct: (id: string) => {
    const mutationKey = ['activities', 'correct', id] as const
    return mutationOptions({
      meta,
      mutationKey,
      scope: { id: 'activities' },
      mutationFn: async (corrections: Correction[], { client }) => {
        if (client.isMutating({ mutationKey }) > 1) return null
        const along = await client.fetchQuery(mapAlongQueries.saved(id))
        return ask(activities.correct, { params: { id }, body: { corrections, along } })
      },
      onMutate: async (corrections, { client }) => {
        const { queryKey } = activityQueries.get(id)
        await client.cancelQueries({ queryKey })
        const before = client.getQueryData(queryKey)
        client.setQueryData(queryKey, (now) => now && { item: { ...now.item, corrections, readFrom: null } })
        return { before }
      },
      onError: (_error, _sent, shown, { client }) => {
        if (queryIsLast(client, mutationKey)) client.setQueryData(activityQueries.get(id).queryKey, shown?.before)
      },
    })
  },
  clock: (id: string) => {
    const mutationKey = ['activities', 'clock', id] as const
    return mutationOptions({
      meta,
      mutationKey,
      scope: { id: 'activities' },
      mutationFn: (body: ActivityClock) => ask(activities.clock, { params: { id }, body }),
      onMutate: async (clock, { client }) => {
        const { queryKey } = activityQueries.going()
        await client.cancelQueries({ queryKey })
        const before = client.getQueryData(queryKey)
        client.setQueryData(queryKey, (now) => (now?.item?.id === id ? { item: { ...now.item, ...clock } } : now))
        return { before }
      },
      onError: (_error, _sent, shown, { client }) => {
        if (queryIsLast(client, mutationKey)) client.setQueryData(activityQueries.going().queryKey, shown?.before)
      },
    })
  },
}
