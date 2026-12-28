import { healthReadings } from '@/contracts/healthReadings'
import { ReadingService } from '@/services/body/ReadingService'
import { routes } from './routes'

export default routes(healthReadings, {
  save: async ({ scope, user, body }) => ({
    changed: await scope.use(ReadingService).save(user, body),
  }),
})
