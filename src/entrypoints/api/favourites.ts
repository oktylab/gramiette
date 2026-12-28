import { favourites } from '@/contracts/favourites'
import { FavouriteService } from '@/services/foods/FavouriteService'
import { routes } from './routes'

export default routes(favourites, {
  list: async ({ scope, user }) => ({
    items: await scope.use(FavouriteService).list(user.id),
  }),

  save: async ({ scope, user, params }) => {
    await scope.use(FavouriteService).save(user.id, params.foodId)
    return { favourite: true as const }
  },

  remove: async ({ scope, user, params }) => {
    await scope.use(FavouriteService).remove(user.id, params.foodId)
    return { favourite: false as const }
  },
})
