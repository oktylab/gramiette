import { mutationOptions } from '@tanstack/react-query'
import { type CorrectedProfile, profile, type ProfileInput } from '@/shared/schemas/profile/profile'
import { ask } from '@/frontend/services/api/apiRequest'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { movesNumbers, movesPlan, prefsBefore, withPrefs } from '@/frontend/utils/profilePrefs'
import { profileQueries } from './profileQueries'
import { QUERY_OUTDATES } from '@/frontend/config/query/queryOutdates'
import { queryRefresh } from '@/frontend/services/query/queryRefresh'
import { queryIsLast } from '@/frontend/services/query/queryIsLast'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const mutationKey = ['profile', 'change'] as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProfileChanging {
  keepsTarget?: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ProfileShown {
  before: ProfileInput
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const profileMutations = {
  change: ({ keepsTarget = false }: ProfileChanging = {}) =>
    mutationOptions({
      mutationKey,
      scope: { id: 'profile' },
      mutationFn: async (body: ProfileInput): Promise<CorrectedProfile> => {
        if (!keepsTarget && movesPlan(body))
          return ask(profile.correct, { query: { date: clockCalendar.localISO() }, body })
        return { user: (await ask(profile.change, { body })).item, target: null }
      },
      onMutate: async (change, { client }): Promise<ProfileShown> => {
        const { queryKey } = profileQueries.get()
        await client.cancelQueries({ queryKey })
        const now = client.getQueryData(queryKey)
        client.setQueryData(queryKey, now && { item: withPrefs(now.item, change) })
        return { before: now ? prefsBefore(now.item, change) : {} }
      },
      onError: (_error, _change, shown, { client }) => {
        if (!queryIsLast(client, mutationKey)) return
        client.setQueryData(
          profileQueries.get().queryKey,
          (now) => now && { item: withPrefs(now.item, shown?.before ?? {}) },
        )
      },
      onSettled: (saved, _error, change, _shown, { client }) => {
        const { queryKey } = profileQueries.get()
        if (movesNumbers(change)) void queryRefresh(client, QUERY_OUTDATES.profile)
        if (!queryIsLast(client, mutationKey)) return
        if (saved) client.setQueryData(queryKey, { item: saved.user })
        else void client.invalidateQueries({ queryKey })
      },
    }),
  remove: () =>
    mutationOptions({ meta: { invalidates: QUERY_OUTDATES.nothing }, mutationFn: () => ask(profile.remove, {}) }),
}
