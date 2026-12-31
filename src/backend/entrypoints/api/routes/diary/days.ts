import { days } from '@/shared/schemas/diary/days'
import { routes } from '@/backend/entrypoints/api/http/routeGroup'
import { DayService } from '@/backend/services/diary/DayService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default routes(days, {
  list: async ({ scope, user, query }) => ({
    items: await scope.use(DayService).list(user.id, query),
  }),

  get: async ({ scope, user, params }) => ({
    item: await scope.use(DayService).get(user.id, params.date),
  }),

  change: async ({ scope, user, params, body }) => ({
    item: await scope.use(DayService).change(user.id, params.date, body),
  }),
})
