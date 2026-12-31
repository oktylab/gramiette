import { nutrients } from '@/shared/schemas/nutrients/nutrients'
import { phoneToday } from '@/shared/utils/days'
import { routes } from '@/backend/entrypoints/api/http/routeGroup'
import { NutrientNeedService } from '@/backend/services/nutrients/NutrientNeedService'
import { NutrientService } from '@/backend/services/nutrients/NutrientService'
import { NutrientSourceService } from '@/backend/services/nutrients/NutrientSourceService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default routes(nutrients, {
  needs: ({ scope, user, query }) => scope.use(NutrientNeedService).get(user, query.date),

  report: ({ scope, user, query }) => scope.use(NutrientService).report(user, query, query.date),

  history: ({ scope, user, params, query: { date, ...range } }) =>
    scope.use(NutrientService).history(user, params.code, range, date),

  sources: ({ scope, user, params, query }) =>
    scope.use(NutrientSourceService).list(user, params.code, query.per, query.date ?? phoneToday(null)),
})
