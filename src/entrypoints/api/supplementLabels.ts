import { supplementLabels } from '@/contracts/supplementLabels'
import { SupplementLabelService } from '@/services/supplements/SupplementLabelService'
import { routes } from './routes'

export default routes(supplementLabels, {
  list: async ({ scope, query }) => ({
    items: await scope.use(SupplementLabelService).list(query.q),
  }),

  save: async ({ scope, user, params }) => ({
    supplement: await scope.use(SupplementLabelService).save(user.id, params.labelId),
  }),
})
