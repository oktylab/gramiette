import { recentSearches } from '@/contracts/recentSearches'
import { RecentSearchService } from '@/services/foods/RecentSearchService'
import { routes } from './routes'

export default routes(recentSearches, {
  list: async ({ scope, user }) => ({
    items: await scope.use(RecentSearchService).list(user.id),
  }),
})
