import { activities } from '@/contracts/activities'
import { DONE } from '@/contracts/fields'
import { routes } from '@/entrypoints/api/routeGroup'
import { ActivityFileService } from '@/services/activity/ActivityFileService'
import { ActivityService } from '@/services/activity/ActivityService'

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

  takeIn: async ({ scope, user, body }) => ({
    isAdded: await scope.use(ActivityFileService).takeIn(user.id, body),
  }),

  get: async ({ scope, user, params }) => ({
    item: await scope.use(ActivityService).get(user.id, params.id),
  }),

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
    item: await scope.use(ActivityService).correct(user.id, params.id, body.corrections),
  }),

  putBack: async ({ scope, user, body }) => {
    await scope.use(ActivityService).putBack(user.id, body)
    return DONE
  },

  putBackGoing: async ({ scope, user, body }) => ({
    item: await scope.use(ActivityService).putBackGoing(user.id, body),
  }),

  remove: async ({ scope, user, params }) => {
    await scope.use(ActivityService).remove(user.id, params.id)
    return DONE
  },
})
