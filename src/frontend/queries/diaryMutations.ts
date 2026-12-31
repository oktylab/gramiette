import { mutationOptions } from '@tanstack/react-query'
import type { Sent } from '@/shared/core/endpoint'
import { type DayInput, days } from '@/shared/schemas/diary/days'
import { diaryEntries, type Entry, type EntryPlaceInput } from '@/shared/schemas/diary/diaryEntries'
import { QUERY_OUTDATES } from '@/frontend/config/query/queryOutdates'
import { ask } from '@/frontend/services/api/apiRequest'
import { type FoodLogged, logInOrder, removeEntries } from '@/frontend/services/foods/foodLogFood'
import { diaryQueries } from './diaryQueries'
import { queryIsLast } from '@/frontend/services/query/queryIsLast'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const meta = { invalidates: QUERY_OUTDATES.diaryEntries }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const diaryMutations = {
  add: () =>
    mutationOptions({
      meta,
      mutationFn: (body: Sent<typeof diaryEntries.add>['body']) => ask(diaryEntries.add, { body }),
    }),
  change: () =>
    mutationOptions({
      meta,
      mutationFn: ({ id, ...body }: Sent<typeof diaryEntries.change>['body'] & { id: string }) =>
        ask(diaryEntries.change, { params: { id }, body }),
    }),
  remove: () => mutationOptions({ meta, mutationFn: ({ id }: Entry) => ask(diaryEntries.remove, { params: { id } }) }),
  removeAll: () => mutationOptions({ meta, mutationFn: removeEntries }),
  log: () => mutationOptions({ meta, mutationFn: ({ calls }: FoodLogged) => logInOrder(calls) }),
  copy: (meal: string, fromDate: string) =>
    mutationOptions({
      meta,
      mutationFn: async (days: string[]) => {
        const added: string[] = []
        for (const toDate of days) {
          const body = { fromDate, toDate, fromMeal: meal, toMeal: meal }
          added.push(...(await ask(diaryEntries.copy, { body })).items.map(({ id }) => id))
        }
        return added
      },
    }),
  move: () =>
    mutationOptions({
      meta,
      mutationFn: ({ id, ...body }: EntryPlaceInput & { id: string }) =>
        ask(diaryEntries.move, { params: { id }, body }),
    }),
  duplicate: () =>
    mutationOptions({
      meta,
      mutationFn: (id: string) => ask(diaryEntries.duplicate, { params: { id }, body: {} }),
    }),
  unpack: () => mutationOptions({ meta, mutationFn: ({ id }: Entry) => ask(diaryEntries.unpack, { params: { id } }) }),
  pack: () =>
    mutationOptions({
      meta,
      mutationFn: (body: Sent<typeof diaryEntries.pack>['body']) => ask(diaryEntries.pack, { body }),
    }),
  changeDay: (date: string) => {
    const mutationKey = ['days', 'change', date] as const
    return mutationOptions({
      meta: { invalidates: QUERY_OUTDATES.days },
      mutationKey,
      scope: { id: 'days' },
      mutationFn: (body: DayInput) => ask(days.change, { params: { date }, body }),
      onMutate: async (change, { client }) => {
        const { queryKey } = diaryQueries.day(date)
        await client.cancelQueries({ queryKey })
        const before = client.getQueryData(queryKey)
        client.setQueryData(queryKey, (now) => now && { ...now, day: { ...now.day, ...change } })
        return { before }
      },
      onError: (_error, _change, result, { client }) => {
        if (queryIsLast(client, mutationKey)) client.setQueryData(diaryQueries.day(date).queryKey, result?.before)
      },
    })
  },
}
