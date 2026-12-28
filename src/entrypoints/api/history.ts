import { history } from '@/contracts/history'
import { HistoryService } from '@/services/analytics/HistoryService'
import { routes } from './routes'

export default routes(history, {
  get: ({ scope, user, query: { from, to } }) => scope.use(HistoryService).get(user, from, to),
})
