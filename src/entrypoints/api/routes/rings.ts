import { rings } from '@/contracts/rings'
import { routes } from '@/entrypoints/api/routeGroup'
import { RingService } from '@/services/analytics/RingService'

export default routes(rings, {
  list: async ({ scope, user, query: { from, to } }) => ({
    days: await scope.use(RingService).list(user, from, to),
  }),
})
