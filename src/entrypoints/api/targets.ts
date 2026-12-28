import { targets } from '@/contracts/targets'
import { TargetService } from '@/services/energy/TargetService'
import { routes } from './routes'

export default routes(targets, {
  get: ({ scope, user, query }) => scope.use(TargetService).on(user, query.date),

  save: async ({ scope, user, body }) => ({
    target: await scope.use(TargetService).save(user.id, body),
  }),

  swapDay: ({ scope, user, body }) => scope.use(TargetService).swapDay(user, body),
})
