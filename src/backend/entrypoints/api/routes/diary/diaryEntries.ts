import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import { routes } from '@/backend/entrypoints/api/http/routeGroup'
import { EntryService } from '@/backend/services/diary/EntryService'
import { RecipeEntryService } from '@/backend/services/diary/RecipeEntryService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default routes(diaryEntries, {
  add: async ({ scope, user, body }) => ({
    item: await scope.use(EntryService).add(user, body),
  }),

  change: async ({ scope, user, params, body }) => ({
    item: await scope.use(EntryService).change(user, params.id, body),
  }),

  remove: async ({ scope, user, params }) => {
    await scope.use(EntryService).remove(user.id, params.id)
    return { ok: true as const }
  },

  move: async ({ scope, user, params, body }) => {
    await scope.use(EntryService).move(user, params.id, body)
    return { ok: true as const }
  },

  duplicate: async ({ scope, user, params, body }) => ({
    item: await scope.use(EntryService).duplicate(user, params.id, body),
  }),

  copy: async ({ scope, user, body }) => ({
    items: await scope.use(EntryService).copy(user, body),
  }),

  unpack: ({ scope, user, params }) => scope.use(RecipeEntryService).unpack(user.id, params.id),

  pack: async ({ scope, user, body }) => ({
    item: await scope.use(RecipeEntryService).pack(user.id, body),
  }),
})
