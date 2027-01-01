import { activities } from '@/shared/schemas/activity/activities'
import { file } from '@/backend/entrypoints/api/http/responses'
import { routes } from '@/backend/entrypoints/api/http/routeGroup'
import { ActivityFileService } from '@/backend/services/activity/ActivityFileService'
import { ActivityMapService } from '@/backend/services/activity/ActivityMapService'
import { ActivityService } from '@/backend/services/activity/ActivityService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default routes(activities, {
  list: async ({ scope, user, query }) => ({
    items: await scope.use(ActivityService).list(user.id, query),
  }),

  going: async ({ scope, user }) => ({
    item: await scope.use(ActivityService).going(user.id),
  }),

  times: async ({ scope, user }) => ({
    items: await scope.use(ActivityFileService).times(user.id),
  }),

  unmapped: async ({ scope, user }) => ({
    items: await scope.use(ActivityMapService).unmapped(user.id),
  }),

  import: async ({ scope, user, body }) => ({
    item: await scope.use(ActivityFileService).import(user.id, body),
  }),

  get: async ({ scope, user, params }) => ({
    item: await scope.use(ActivityService).get(user.id, params.id),
  }),

  file: async ({ scope, user, params }) => file(await scope.use(ActivityFileService).file(user.id, params.id)),

  start: async ({ scope, user, body }) => ({
    item: await scope.use(ActivityService).start(user.id, body),
  }),

  clock: async ({ scope, user, params, body }) => ({
    item: await scope.use(ActivityService).clock(user.id, params.id, body),
  }),

  finish: async ({ scope, user, params, body }) => ({
    item: await scope.use(ActivityService).finish(user.id, params.id, body),
  }),

  reopen: async ({ scope, user, params, body }) => ({
    item: await scope.use(ActivityService).reopen(user.id, params.id, body),
  }),

  change: async ({ scope, user, params, body }) => ({
    item: await scope.use(ActivityService).change(user.id, params.id, body.kind),
  }),

  correct: async ({ scope, user, params, body }) => ({
    item: await scope.use(ActivityService).correct(user.id, params.id, body),
  }),

  fill: async ({ scope, user, params, body }) => ({
    item: await scope.use(ActivityMapService).fill(user.id, params.id, body),
  }),

  restore: async ({ scope, user, body }) => {
    await scope.use(ActivityService).restore(user.id, body)
    return { ok: true as const }
  },

  restoreGoing: async ({ scope, user, body }) => ({
    item: await scope.use(ActivityService).restoreGoing(user.id, body),
  }),

  remove: async ({ scope, user, params }) => {
    await scope.use(ActivityService).remove(user.id, params.id)
    return { ok: true as const }
  },
})
