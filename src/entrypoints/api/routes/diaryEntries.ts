import { diaryEntries } from '@/contracts/diaryEntries'
import { DONE } from '@/contracts/fields'
import { routes } from '@/entrypoints/api/routeGroup'
import { EntryService } from '@/services/diary/EntryService'
import { RecipeEntryService } from '@/services/diary/RecipeEntryService'

export default routes(diaryEntries, {
  add: async ({ scope, user, body }) => ({
    entry: await scope.use(EntryService).add(user, body),
  }),

  change: async ({ scope, user, params, body }) => ({
    entry: await scope.use(EntryService).change(user, params.id, body),
  }),

  remove: async ({ scope, user, params }) => {
    await scope.use(EntryService).remove(user.id, params.id)
    return DONE
  },

  move: async ({ scope, user, params, body }) => {
    await scope.use(EntryService).move(user, params.id, body)
    return DONE
  },

  duplicate: async ({ scope, user, params, body }) => ({
    entry: await scope.use(EntryService).duplicate(user, params.id, body),
  }),

  copy: async ({ scope, user, body }) => ({
    entries: await scope.use(EntryService).copy(user, body),
  }),

  unpack: ({ scope, user, params }) => scope.use(RecipeEntryService).unpack(user.id, params.id),

  pack: async ({ scope, user, body }) => ({
    entry: await scope.use(RecipeEntryService).pack(user.id, body),
  }),
})
