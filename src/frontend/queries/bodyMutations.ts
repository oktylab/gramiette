import { mutationOptions } from '@tanstack/react-query'
import type { Sent } from '@/shared/core/endpoint'
import { type Reading, readings } from '@/shared/schemas/body/readings'
import { QUERY_OUTDATES } from '@/frontend/config/query/queryOutdates'
import { ask } from '@/frontend/services/api/apiRequest'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const meta = { invalidates: QUERY_OUTDATES.readings }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const bodyMutations = {
  add: () =>
    mutationOptions({
      meta,
      mutationFn: async (found: Sent<typeof readings.add>['body'][]) => {
        for (const body of found) await ask(readings.add, { body })
      },
    }),
  remove: () => mutationOptions({ meta, mutationFn: ({ id }: Reading) => ask(readings.remove, { params: { id } }) }),
}
