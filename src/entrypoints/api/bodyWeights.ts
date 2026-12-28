import { bodyWeights } from '@/contracts/bodyWeights'
import { DONE } from '@/contracts/common'
import { WeightService } from '@/services/body/WeightService'
import { routes } from './routes'

export default routes(bodyWeights, {
  list: async ({ scope, user, query }) => ({
    items: await scope.use(WeightService).list(user.id, query.from, query.to),
  }),

  save: async ({ scope, user, body }) => ({
    item: await scope.use(WeightService).save(user.id, body),
  }),

  remove: async ({ scope, user, params }) => {
    await scope.use(WeightService).remove(user.id, params.id)
    return DONE
  },
})
