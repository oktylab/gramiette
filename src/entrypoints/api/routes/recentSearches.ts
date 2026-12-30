import { recentSearches } from '@/contracts/recentSearches'
import { routes } from '@/entrypoints/api/routeGroup'

export default routes(recentSearches, {
  list: ({ user }) => Promise.resolve({ items: user.recentSearches }),
})
