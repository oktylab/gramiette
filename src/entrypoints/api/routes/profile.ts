import { DONE } from '@/contracts/fields'
import { profile } from '@/contracts/profile'
import { routes } from '@/entrypoints/api/routeGroup'
import { CorrectionService } from '@/services/energy/CorrectionService'
import { ProfileService } from '@/services/profile/ProfileService'

export default routes(profile, {
  get: async ({ scope, user }) => ({
    user: scope.use(ProfileService).toUser(user),
  }),

  change: async ({ scope, user, body }) => ({
    user: await scope.use(ProfileService).change(user.id, body),
  }),

  correct: ({ scope, user, query, body }) => scope.use(CorrectionService).save(user, query.date, body),

  erase: async ({ scope, user }) => {
    await scope.use(ProfileService).erase(user.id)
    return DONE
  },
})
