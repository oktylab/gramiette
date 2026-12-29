import { recentSearches } from '@/contracts/recentSearches'
import { routes } from './routes'

export default routes(recentSearches, {
  list: ({ user }) => Promise.resolve({ items: user.recentSearches }),
})
