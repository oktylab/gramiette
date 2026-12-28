import { DONE } from '@/contracts/common'
import { recipes } from '@/contracts/recipes'
import { UnpackService } from '@/services/diary/UnpackService'
import { RecipeService } from '@/services/recipes/RecipeService'
import { routes } from './routes'

export default routes(recipes, {
  list: async ({ scope, user }) => ({
    items: await scope.use(RecipeService).list(user.id),
  }),

  create: async ({ scope, user, body: { replace, usedIn, ...input } }) => ({
    recipe: replace
      ? await scope.use(UnpackService).recipeFrom(user, replace, input)
      : await scope.use(RecipeService).create(user.id, input, usedIn),
  }),

  get: async ({ scope, user, params }) => ({
    recipe: await scope.use(RecipeService).get(user.id, params.id),
  }),

  change: async ({ scope, user, params, body }) => ({
    recipe: await scope.use(RecipeService).change(user.id, params.id, body),
  }),

  remove: async ({ scope, user, params }) => ({
    ...DONE,
    usedIn: await scope.use(RecipeService).remove(user.id, params.id),
  }),
})
