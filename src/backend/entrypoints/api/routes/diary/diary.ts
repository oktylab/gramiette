import { diary } from '@/shared/schemas/diary/diary'
import { routes } from '@/backend/entrypoints/api/http/routeGroup'
import { AverageService } from '@/backend/services/diary/AverageService'
import { CompanionService } from '@/backend/services/diary/CompanionService'
import { DiaryService } from '@/backend/services/diary/DiaryService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default routes(diary, {
  get: ({ scope, user, params }) => scope.use(DiaryService).get(user, params.date),

  average: ({ scope, user, params, query }) => scope.use(AverageService).meal(user, query.meal, params.date),

  companions: ({ scope, user, params }) => scope.use(CompanionService).list(user.id, params.date),
})
