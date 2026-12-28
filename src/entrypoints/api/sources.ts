import { DONE } from '@/contracts/common'
import { sources } from '@/contracts/sources'
import { CatalogueService } from '@/services/foods/CatalogueService'
import { routes } from './routes'

export default routes(sources, {
  list: ({ scope }) => Promise.resolve({ sources: scope.use(CatalogueService).sources() }),

  bring: async ({ scope }) => {
    await scope.use(CatalogueService).update()
    return DONE
  },
})
