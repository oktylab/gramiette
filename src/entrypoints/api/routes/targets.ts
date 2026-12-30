import { targets } from '@/contracts/targets'
import { routes } from '@/entrypoints/api/routeGroup'
import { TargetService } from '@/services/energy/TargetService'

export default routes(targets, {
  get: ({ scope, user, query }) => scope.use(TargetService).on(user, query.date),

  save: async ({ scope, user, body }) => ({
    target: await scope.use(TargetService).save(user.id, body),
  }),
})
