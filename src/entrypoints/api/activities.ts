import { activities } from '@/contracts/activities'
import { DONE } from '@/contracts/common'
import { ActivityService } from '@/services/activity/ActivityService'
import { routes } from './routes'

export default routes(activities, {
  list: async ({ scope, user, query }) => ({
    items: await scope.use(ActivityService).list(user.id, query),
  }),

  going: async ({ scope, user }) => ({
    item: await scope.use(ActivityService).going(user.id),
  }),

  get: async ({ scope, user, params }) => ({
    item: await scope.use(ActivityService).get(user.id, params.id),
  }),

  start: async ({ scope, user, body }) => ({
    item: await scope.use(ActivityService).start(user.id, body),
  }),

  add: async ({ scope, user, body }) => ({
    item: await scope.use(ActivityService).add(user.id, body),
  }),

  change: async ({ scope, user, params, body }) => ({
    item: await scope.use(ActivityService).change(user.id, params.id, body),
  }),

  finish: async ({ scope, user, params, body }) => ({
    item: await scope.use(ActivityService).finish(user.id, params.id, body),
  }),

  reopen: async ({ scope, user, params, body }) => ({
    item: await scope.use(ActivityService).reopen(user.id, params.id, body.at),
  }),

  cut: async ({ scope, user, params, body }) => ({
    item: await scope.use(ActivityService).cut(user.id, params.id, body),
  }),

  putBack: async ({ scope, user, body }) => ({
    item: await scope.use(ActivityService).putBack(user.id, body),
  }),

  remove: async ({ scope, user, params }) => {
    await scope.use(ActivityService).remove(user.id, params.id)
    return DONE
  },
})
