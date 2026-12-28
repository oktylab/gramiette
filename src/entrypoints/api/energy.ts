import { energy } from '@/contracts/energy'
import { EnergyService } from '@/services/energy/EnergyService'
import { routes } from './routes'

export default routes(energy, {
  get: ({ scope, user, query }) => scope.use(EnergyService).state(user, query.date),
})
