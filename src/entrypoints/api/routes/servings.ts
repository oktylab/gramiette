import { DONE } from '@/contracts/fields'
import { servings } from '@/contracts/servings'
import { routes } from '@/entrypoints/api/routeGroup'
import { ServingService } from '@/services/foods/ServingService'

export default routes(servings, {
  list: async ({ scope, user }) => ({
    items: await scope.use(ServingService).list(user.id),
  }),

  save: async ({ scope, user, body }) => ({
    serving: await scope.use(ServingService).save(user.id, body),
  }),

  remove: async ({ scope, user, params }) => {
    await scope.use(ServingService).remove(user.id, params.id)
    return DONE
  },
})
