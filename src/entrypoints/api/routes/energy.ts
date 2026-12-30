import { energy } from '@/contracts/energy'
import { routes } from '@/entrypoints/api/routeGroup'
import { EnergyService } from '@/services/energy/EnergyService'

export default routes(energy, {
  get: ({ scope, user, query }) => scope.use(EnergyService).state(user, query.date),
})
