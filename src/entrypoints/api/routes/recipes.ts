import { DONE } from '@/contracts/fields'
import { recipes } from '@/contracts/recipes'
import { routes } from '@/entrypoints/api/routeGroup'
import { RecipeEntryService } from '@/services/diary/RecipeEntryService'
import { RecipeService } from '@/services/recipes/RecipeService'

export default routes(recipes, {
  list: async ({ scope, user }) => ({
    items: await scope.use(RecipeService).list(user.id),
  }),

  save: async ({ scope, user, body }) => ({
    recipe: await scope.use(RecipeService).save(user.id, body),
  }),

  saveEaten: async ({ scope, user, body }) => ({
    recipe: await scope.use(RecipeEntryService).saveEaten(user.id, body),
  }),

  get: async ({ scope, user, params }) => ({
    recipe: await scope.use(RecipeService).get(user.id, params.id),
  }),

  change: async ({ scope, user, params, body }) => ({
    recipe: await scope.use(RecipeService).change(user.id, params.id, body),
  }),

  remove: async ({ scope, user, params }) => ({
    ...DONE,
    undo: await scope.use(RecipeService).remove(user.id, params.id),
  }),

  restore: async ({ scope, user, body }) => {
    await scope.use(RecipeService).restore(user.id, body)
    return DONE
  },

  logFoods: async ({ scope, user, params, body }) => ({
    entries: await scope.use(RecipeEntryService).logFoods(user, params.id, body),
  }),
})
