import { loggedFoods } from '@/shared/schemas/diary/loggedFoods'
import { routes } from '@/backend/entrypoints/api/http/routeGroup'
import { LoggedFoodService } from '@/backend/services/diary/LoggedFoodService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default routes(loggedFoods, {
  recent: async ({ scope, user }) => ({
    items: await scope.use(LoggedFoodService).recent(user.id),
  }),

  frequent: async ({ scope, user, query }) => ({
    items: await scope.use(LoggedFoodService).frequent(user.id, query),
  }),

  amounts: async ({ scope, user, params }) => ({
    items: await scope.use(LoggedFoodService).amounts(user.id, params.id),
  }),
})
