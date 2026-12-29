import { RECENT_SEARCHES_KEPT } from '@/config/foods'
import { Service } from '@/core/Service'
import { ProfileRepository } from '@/repositories/profile/ProfileRepository'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class RecentSearchService extends Service {
  private readonly profiles = this.scope.use(ProfileRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Newest first. One letter is a search on its way to another.
  save(userId: string, words: string): Promise<void> {
    return this.transaction(async (tx) => {
      if (words.length < 2) return
      const { recentSearches } = await tx.profiles.locked(userId)
      const others = recentSearches.filter((search) => search !== words)
      await tx.profiles.update(userId, { recentSearches: [words, ...others].slice(0, RECENT_SEARCHES_KEPT) })
    })
  }
}
