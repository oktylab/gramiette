import { measurements } from '@/contracts/measurements'
import { DONE } from '@/contracts/common'
import { MeasurementService } from '@/services/body/MeasurementService'
import { routes } from './routes'

export default routes(measurements, {
  list: async ({ scope, user, query }) => ({
    items: await scope.use(MeasurementService).list(user.id, query.from, query.to),
  }),

  save: async ({ scope, user, body }) => ({
    item: await scope.use(MeasurementService).save(user.id, body),
  }),

  remove: async ({ scope, user, params }) => {
    await scope.use(MeasurementService).remove(user.id, params.id)
    return DONE
  },
})
