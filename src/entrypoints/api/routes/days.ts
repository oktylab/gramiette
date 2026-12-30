import { days } from '@/contracts/days'
import { routes } from '@/entrypoints/api/routeGroup'
import { DayService } from '@/services/days/DayService'

export default routes(days, {
  list: async ({ scope, user, query }) => ({
    items: await scope.use(DayService).list(user.id, query.from, query.to),
  }),

  get: async ({ scope, user, params }) => ({
    day: await scope.use(DayService).get(user.id, params.date),
  }),

  save: async ({ scope, user, params, body }) => ({
    day: await scope.use(DayService).save(user.id, params.date, body),
  }),
})
