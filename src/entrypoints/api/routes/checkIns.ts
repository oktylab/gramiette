import { checkIns } from '@/contracts/checkIns'
import { routes } from '@/entrypoints/api/routeGroup'
import { CheckInService } from '@/services/energy/CheckInService'
import { DecisionService } from '@/services/energy/DecisionService'

export default routes(checkIns, {
  list: async ({ scope, user }) => ({
    history: await scope.use(CheckInService).list(user.id),
  }),

  save: async ({ scope, user, query, body }) => ({
    checkIn: await scope.use(DecisionService).save(user, query.date, body),
  }),
})
