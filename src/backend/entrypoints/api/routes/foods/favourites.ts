import { favourites } from '@/shared/schemas/foods/favourites'
import { routes } from '@/backend/entrypoints/api/http/routeGroup'
import { FavouriteService } from '@/backend/services/foods/FavouriteService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default routes(favourites, {
  list: async ({ scope, user }) => ({
    items: await scope.use(FavouriteService).list(user.id),
  }),

  save: async ({ scope, user, params }) => {
    await scope.use(FavouriteService).save(user.id, params.id)
    return { ok: true as const }
  },

  remove: async ({ scope, user, params }) => {
    await scope.use(FavouriteService).remove(user.id, params.id)
    return { ok: true as const }
  },
})
