import { DONE } from '@/contracts/common'
import { intakes } from '@/contracts/intakes'
import { IntakeService } from '@/services/supplements/IntakeService'
import { routes } from './routes'

export default routes(intakes, {
  list: async ({ scope, user, query }) => ({
    items: await scope.use(IntakeService).list(user.id, query.from, query.to),
  }),

  save: async ({ scope, user, body }) => ({
    intake: await scope.use(IntakeService).save(user.id, body),
  }),

  remove: async ({ scope, user, params }) => {
    await scope.use(IntakeService).remove(user.id, params.id)
    return DONE
  },
})
