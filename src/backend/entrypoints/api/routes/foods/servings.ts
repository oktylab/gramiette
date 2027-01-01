import { servings } from '@/shared/schemas/foods/servings'
import { routes } from '@/backend/entrypoints/api/http/routeGroup'
import { ServingService } from '@/backend/services/foods/ServingService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default routes(servings, {
  list: async ({ scope, user }) => ({
    items: await scope.use(ServingService).list(user.id),
  }),

  add: async ({ scope, user, body }) => ({
    item: await scope.use(ServingService).add(user.id, body),
  }),

  remove: async ({ scope, user, params }) => {
    await scope.use(ServingService).remove(user.id, params.id)
    return { ok: true as const }
  },
})
