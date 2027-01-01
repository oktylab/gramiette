import { FOODS_KEPT } from '@/backend/config/foods/foods'
import { Service } from '@/backend/core/Service'
import { ProfileRepository } from '@/backend/repositories/profile/ProfileRepository'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class RecentSearchService extends Service {
  private readonly profiles = this.scope.use(ProfileRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  save(userId: string, words: string): Promise<void> {
    return this.transaction(async (tx) => {
      if (words.length < 2) return
      const { recentSearches } = await tx.profiles.locked(userId)
      const others = recentSearches.filter((search) => search !== words)
      await tx.profiles.change(userId, { recentSearches: [words, ...others].slice(0, FOODS_KEPT.recentSearches) })
    })
  }
}
