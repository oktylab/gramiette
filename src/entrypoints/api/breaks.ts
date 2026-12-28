import { breaks } from '@/contracts/breaks'
import { BreakService } from '@/services/energy/BreakService'
import { routes } from './routes'

export default routes(breaks, {
  start: async ({ scope, user, query, body }) => ({
    break: await scope.use(BreakService).start(user, query.date, body.days),
  }),

  end: async ({ scope, user, query }) => {
    await scope.use(BreakService).end(user.id, query.date)
    return { break: null }
  },
})
