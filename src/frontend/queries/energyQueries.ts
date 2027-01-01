import { queryOptions } from '@tanstack/react-query'
import { checkIns } from '@/shared/schemas/energy/checkIns'
import { energy } from '@/shared/schemas/energy/energy'
import { goals } from '@/shared/schemas/energy/goals'
import { targets } from '@/shared/schemas/energy/targets'
import { ask } from '@/frontend/services/api/apiRequest'
import { storageNoteTarget } from '@/frontend/services/storage/storageNoteTarget'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const energyQueries = {
  state: (date: string) =>
    queryOptions({ queryKey: ['energy', 'get', date], queryFn: () => ask(energy.get, { query: { date } }) }),
  goals: () => queryOptions({ queryKey: ['goals', 'list'], queryFn: () => ask(goals.list, {}) }),
  targets: (date: string) =>
    queryOptions({
      queryKey: ['targets', 'get', date],
      queryFn: async () => {
        const plan = await ask(targets.get, { params: { date } })
        storageNoteTarget(date, plan.current)
        return plan
      },
    }),
  checkIns: () => queryOptions({ queryKey: ['checkIns', 'list'], queryFn: () => ask(checkIns.list, {}) }),
}
