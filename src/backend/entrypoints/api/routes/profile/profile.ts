import { profile } from '@/shared/schemas/profile/profile'
import { routes } from '@/backend/entrypoints/api/http/routeGroup'
import { CorrectionService } from '@/backend/services/energy/CorrectionService'
import { ProfileService } from '@/backend/services/profile/ProfileService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default routes(profile, {
  get: async ({ scope, user }) => ({
    item: scope.use(ProfileService).toUser(user),
  }),

  change: async ({ scope, user, body }) => ({
    item: await scope.use(ProfileService).change(user.id, body),
  }),

  correct: ({ scope, user, query, body }) => scope.use(CorrectionService).correct(user, query.date, body),

  remove: async ({ scope, user }) => {
    await scope.use(ProfileService).remove(user.id)
    return { ok: true as const }
  },
})
