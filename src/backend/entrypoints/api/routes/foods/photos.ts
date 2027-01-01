import { photos } from '@/shared/schemas/foods/photos'
import { routes } from '@/backend/entrypoints/api/http/routeGroup'
import { PhotoService } from '@/backend/services/foods/PhotoService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default routes(photos, {
  get: async ({ scope, user, params }) => ({
    item: await scope.use(PhotoService).get(user.id, params.id),
  }),

  add: async ({ scope, user, body }) => ({
    item: await scope.use(PhotoService).add(user.id, body.data),
  }),
})
