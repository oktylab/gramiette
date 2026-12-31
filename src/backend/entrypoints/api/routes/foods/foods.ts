import { foods } from '@/shared/schemas/foods/foods'
import { routes } from '@/backend/entrypoints/api/http/routeGroup'
import { FoodSearchService } from '@/backend/services/foods/FoodSearchService'
import { FoodService } from '@/backend/services/foods/FoodService'
import { OwnFoodService } from '@/backend/services/foods/OwnFoodService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default routes(foods, {
  list: ({ scope, user, query }) => scope.use(FoodSearchService).list(user, query),

  own: async ({ scope, user }) => ({
    items: await scope.use(OwnFoodService).list(user.id),
  }),

  categories: async ({ scope, user }) => ({
    items: await scope.use(FoodService).categories(user),
  }),

  get: async ({ scope, user, params }) => ({
    item: await scope.use(FoodService).get(user.id, params.id),
  }),

  add: async ({ scope, user, body }) => ({
    item: await scope.use(OwnFoodService).add(user.id, body),
  }),

  save: async ({ scope, user, params, body }) => ({
    item: await scope.use(OwnFoodService).save(user.id, params.id, body),
  }),

  remove: async ({ scope, user, params }) => {
    await scope.use(OwnFoodService).remove(user.id, params.id)
    return { ok: true as const }
  },

  restore: async ({ scope, user, params }) => ({
    item: await scope.use(OwnFoodService).restore(user.id, params.id),
  }),
})
