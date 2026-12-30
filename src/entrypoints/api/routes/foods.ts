import { DONE } from '@/contracts/fields'
import { foods } from '@/contracts/foods'
import { routes } from '@/entrypoints/api/routeGroup'
import { FoodSearchService } from '@/services/foods/FoodSearchService'
import { FoodService } from '@/services/foods/FoodService'
import { OwnFoodService } from '@/services/foods/OwnFoodService'

export default routes(foods, {
  list: ({ scope, user, query }) => scope.use(FoodSearchService).list(user, query),

  own: async ({ scope, user }) => ({
    items: await scope.use(OwnFoodService).list(user.id),
  }),

  categories: async ({ scope, user }) => ({
    items: await scope.use(FoodService).categories(user),
  }),

  get: async ({ scope, user, params }) => ({
    food: await scope.use(FoodService).get(user.id, params.id),
  }),

  save: async ({ scope, user, body }) => ({
    food: await scope.use(OwnFoodService).save(user.id, body),
  }),

  update: async ({ scope, user, params, body }) => ({
    food: await scope.use(OwnFoodService).update(user.id, params.id, body),
  }),

  remove: async ({ scope, user, params }) => {
    await scope.use(OwnFoodService).remove(user.id, params.id)
    return DONE
  },

  restore: async ({ scope, user, params }) => ({
    food: await scope.use(OwnFoodService).restore(user.id, params.id),
  }),
})
