import { checkIns } from '@/shared/schemas/energy/checkIns'
import { routes } from '@/backend/entrypoints/api/http/routeGroup'

import { DecisionService } from '@/backend/services/energy/DecisionService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default routes(checkIns, {
  list: async ({ scope, user }) => ({
    items: await scope.use(DecisionService).list(user.id),
  }),

  add: async ({ scope, user, query, body }) => ({
    item: await scope.use(DecisionService).add(user, query.date, body),
  }),
})
