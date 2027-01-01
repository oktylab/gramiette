import { mutationOptions } from '@tanstack/react-query'
import { QUERY_OUTDATES } from '@/frontend/config/query/queryOutdates'
import type { UiSpan } from '@/frontend/schemas/uiShapes'
import { logPlacesHere } from '@/frontend/services/log/logPlacesHere'
import { log } from '@/shared/core/Log'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const logMutations = {
  remove: () =>
    mutationOptions({
      meta: { invalidates: QUERY_OUTDATES.logs },
      mutationFn: async (span: UiSpan) => {
        log.flush()
        await (await logPlacesHere()).remove(span)
      },
    }),
}
