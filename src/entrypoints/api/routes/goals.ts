import { goals } from '@/contracts/goals'
import { routes } from '@/entrypoints/api/routeGroup'
import { GoalService } from '@/services/energy/GoalService'

export default routes(goals, {
  list: ({ scope, user }) => scope.use(GoalService).list(user.id),

  save: async ({ scope, user, query, body }) => ({
    current: await scope.use(GoalService).save(user.id, query.date, body),
  }),
})
