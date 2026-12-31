import { history } from '@/shared/schemas/diary/history'
import { routes } from '@/backend/entrypoints/api/http/routeGroup'
import { HistoryService } from '@/backend/services/diary/HistoryService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default routes(history, {
  start: ({ scope, user }) => scope.use(HistoryService).start(user),
  get: ({ scope, user, query: { from, to } }) => scope.use(HistoryService).get(user, from, to),
})
