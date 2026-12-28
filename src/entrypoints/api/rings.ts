import { rings } from '@/contracts/rings'
import { RingService } from '@/services/analytics/RingService'
import { routes } from './routes'

export default routes(rings, {
  list: async ({ scope, user, query: { from, to } }) => ({
    days: await scope.use(RingService).list(user, from, to),
  }),
})
