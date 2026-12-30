import { habits } from '@/contracts/habits'
import { routes } from '@/entrypoints/api/routeGroup'
import { HabitService } from '@/services/diary/HabitService'

export default routes(habits, {
  recent: async ({ scope, user }) => ({
    items: await scope.use(HabitService).recent(user.id),
  }),

  frequent: async ({ scope, user, query }) => ({
    items: await scope.use(HabitService).frequent(user.id, query),
  }),

  amounts: async ({ scope, user, params }) => ({
    items: await scope.use(HabitService).amounts(user.id, params.id),
  }),
})
