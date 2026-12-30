import { nutrients } from '@/contracts/nutrients'
import { phoneToday } from '@/domain/days'
import { routes } from '@/entrypoints/api/routeGroup'
import { NutrientNeedService } from '@/services/nutrients/NutrientNeedService'
import { NutrientService } from '@/services/nutrients/NutrientService'
import { NutrientSourceService } from '@/services/nutrients/NutrientSourceService'

export default routes(nutrients, {
  needs: ({ scope, user, query }) => scope.use(NutrientNeedService).get(user, query.date),

  report: ({ scope, user, query }) => scope.use(NutrientService).report(user, query, query.date),

  history: ({ scope, user, query: { code, date, ...range } }) =>
    scope.use(NutrientService).history(user, code, range, date),

  sources: ({ scope, user, query }) =>
    scope.use(NutrientSourceService).list(user, query.nutrient, query.per, query.date ?? phoneToday(null)),
})
