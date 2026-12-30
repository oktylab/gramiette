import { DONE } from '@/contracts/fields'
import { readings } from '@/contracts/readings'
import { routes } from '@/entrypoints/api/routeGroup'
import { ReadingService } from '@/services/body/ReadingService'

export default routes(readings, {
  list: async ({ scope, user, query: { kind, ...days } }) => ({
    items: await scope.use(ReadingService).list(user.id, days, kind),
  }),

  save: async ({ scope, user, body }) => ({
    item: await scope.use(ReadingService).save(user.id, body),
  }),

  remove: async ({ scope, user, params }) => {
    await scope.use(ReadingService).remove(user.id, params.id)
    return DONE
  },

  saveFromScale: async ({ scope, user, body }) => ({
    changed: await scope.use(ReadingService).saveFromScale(user, body),
  }),
})
