import { goals } from '@/shared/schemas/energy/goals'
import { routes } from '@/backend/entrypoints/api/http/routeGroup'
import { GoalService } from '@/backend/services/energy/GoalService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default routes(goals, {
  list: ({ scope, user }) => scope.use(GoalService).list(user.id),

  add: async ({ scope, user, query, body }) => ({
    item: await scope.use(GoalService).add(user.id, query.date, body),
  }),
})
