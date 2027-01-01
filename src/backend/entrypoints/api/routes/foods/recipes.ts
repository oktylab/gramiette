import { recipes } from '@/shared/schemas/foods/recipes'
import { routes } from '@/backend/entrypoints/api/http/routeGroup'
import { RecipeEntryService } from '@/backend/services/diary/RecipeEntryService'
import { RecipeService } from '@/backend/services/foods/RecipeService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default routes(recipes, {
  add: async ({ scope, user, body }) => ({
    item: await scope.use(RecipeService).add(user.id, body),
  }),

  addEaten: async ({ scope, user, body }) => ({
    item: await scope.use(RecipeEntryService).addEaten(user.id, body),
  }),

  save: async ({ scope, user, params, body }) => ({
    item: await scope.use(RecipeService).save(user.id, params.id, body),
  }),

  logFoods: async ({ scope, user, params, body }) => ({
    items: await scope.use(RecipeEntryService).logFoods(user, params.id, body),
  }),
})
