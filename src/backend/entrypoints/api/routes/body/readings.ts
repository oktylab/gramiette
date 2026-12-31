import { readings } from '@/shared/schemas/body/readings'
import { routes } from '@/backend/entrypoints/api/http/routeGroup'
import { ReadingService } from '@/backend/services/body/ReadingService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default routes(readings, {
  list: async ({ scope, user, query: { kind, ...days } }) => ({
    items: await scope.use(ReadingService).list(user.id, days, kind),
  }),

  add: async ({ scope, user, body }) => ({
    item: await scope.use(ReadingService).add(user.id, body),
  }),

  remove: async ({ scope, user, params }) => {
    await scope.use(ReadingService).remove(user.id, params.id)
    return { ok: true as const }
  },

  import: ({ scope, user, body }) => scope.use(ReadingService).import(user, body),
})
