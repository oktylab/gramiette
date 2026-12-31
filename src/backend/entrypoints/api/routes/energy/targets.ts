import { targets } from '@/shared/schemas/energy/targets'
import { routes } from '@/backend/entrypoints/api/http/routeGroup'
import { TargetService } from '@/backend/services/energy/TargetService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default routes(targets, {
  get: ({ scope, user, params }) => scope.use(TargetService).get(user, params.date),

  save: async ({ scope, user, params, body }) => ({
    item: await scope.use(TargetService).save(user.id, params.date, body),
  }),
})
