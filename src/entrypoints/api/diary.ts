import { diary } from '@/contracts/diary'
import { AverageService } from '@/services/diary/AverageService'
import { CompanionService } from '@/services/diary/CompanionService'
import { DiaryService } from '@/services/diary/DiaryService'
import { routes } from './routes'

export default routes(diary, {
  day: ({ scope, user, params }) => scope.use(DiaryService).day(user, params.date),

  average: ({ scope, user, query }) => scope.use(AverageService).meal(user, query.meal, query.date),

  companions: async ({ scope, user, query }) => ({
    meals: await scope.use(CompanionService).list(user.id, query.date),
  }),
})
