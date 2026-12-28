import { DONE } from '@/contracts/common'
import { savedMeals } from '@/contracts/savedMeals'
import { SavedMealService } from '@/services/diary/SavedMealService'
import { routes } from './routes'

export default routes(savedMeals, {
  list: async ({ scope, user }) => ({
    items: await scope.use(SavedMealService).list(user.id),
  }),

  save: async ({ scope, user, body }) => ({
    meal: await scope.use(SavedMealService).save(user.id, body),
  }),

  remove: async ({ scope, user, params }) => ({
    ...DONE,
    undo: await scope.use(SavedMealService).remove(user.id, params.id),
  }),

  restore: async ({ scope, user, body }) => {
    await scope.use(SavedMealService).restore(user.id, body)
    return DONE
  },

  log: async ({ scope, user, params, body }) => ({
    entries: await scope.use(SavedMealService).log(user, params.id, body),
  }),
})
