import { photos } from '@/contracts/photos'
import { routes } from '@/entrypoints/api/routeGroup'
import { PhotoService } from '@/services/photos/PhotoService'

export default routes(photos, {
  get: async ({ scope, user, params }) => ({
    data: await scope.use(PhotoService).get(user.id, params.id),
  }),

  save: async ({ scope, user, body }) => ({
    id: await scope.use(PhotoService).save(user.id, body.data),
  }),
})
