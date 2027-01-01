import { recordings } from '@/shared/schemas/activity/recordings'
import { routes } from '@/backend/entrypoints/api/http/routeGroup'
import { RecordingService } from '@/backend/services/activity/RecordingService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default routes(recordings, {
  save: async ({ scope, user, params, query, body }) => {
    await scope.use(RecordingService).save(user.id, params.id, query.source, body)
    return { ok: true as const }
  },

  headings: async ({ scope, user, params }) => ({
    item: await scope.use(RecordingService).headings(user.id, params.id),
  }),
})
