import { supplementGuide } from '@/contracts/supplementGuide'
import { SupplementAdviceService } from '@/services/supplements/SupplementAdviceService'
import { routes } from './routes'

export default routes(supplementGuide, {
  list: async ({ scope, user, query }) => ({
    items: await scope.use(SupplementAdviceService).list(user, query.date),
  }),

  get: ({ scope, user, params, query }) => scope.use(SupplementAdviceService).get(user, params.id, query),
})
