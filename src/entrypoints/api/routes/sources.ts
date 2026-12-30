import { DONE } from '@/contracts/fields'
import { sources } from '@/contracts/sources'
import { routes } from '@/entrypoints/api/routeGroup'
import { CatalogueService } from '@/services/foods/CatalogueService'

export default routes(sources, {
  list: ({ scope }) => Promise.resolve({ sources: scope.use(CatalogueService).sources() }),

  bring: async ({ scope }) => {
    await scope.use(CatalogueService).update()
    return DONE
  },
})
