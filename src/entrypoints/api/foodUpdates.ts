import { foodUpdates } from '@/contracts/foodUpdates'
import { FoodUpdateService } from '@/services/foods/FoodUpdateService'
import { routes } from './routes'

export default routes(foodUpdates, {
  check: ({ scope, user, params }) => scope.use(FoodUpdateService).check(user.id, params.id),

  save: async ({ scope, user, params }) => ({
    food: await scope.use(FoodUpdateService).save(user.id, params.id),
  }),
})
