import { history } from '@/contracts/history'
import { HistoryService } from '@/services/analytics/HistoryService'
import { routes } from './routes'

export default routes(history, {
  start: ({ scope, user }) => scope.use(HistoryService).start(user),
  get: ({ scope, user, query: { from, to } }) => scope.use(HistoryService).get(user, from, to),
})
