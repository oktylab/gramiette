import { sources } from '@/shared/schemas/foods/sources'
import { routes } from '@/backend/entrypoints/api/http/routeGroup'
import { CatalogueService } from '@/backend/services/foods/CatalogueService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default routes(sources, {
  list: ({ scope }) => Promise.resolve({ items: scope.use(CatalogueService).sources() }),

  bring: async ({ scope }) => {
    await scope.use(CatalogueService).change()
    return { ok: true as const }
  },
})
