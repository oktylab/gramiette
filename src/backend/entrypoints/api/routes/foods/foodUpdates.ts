import { foodUpdates } from '@/shared/schemas/foods/foodUpdates'
import { routes } from '@/backend/entrypoints/api/http/routeGroup'
import { FoodUpdateService } from '@/backend/services/foods/FoodUpdateService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default routes(foodUpdates, {
  get: ({ scope, user, params }) => scope.use(FoodUpdateService).get(user.id, params.id),

  apply: async ({ scope, user, params }) => ({
    item: await scope.use(FoodUpdateService).apply(user.id, params.id),
  }),
})
