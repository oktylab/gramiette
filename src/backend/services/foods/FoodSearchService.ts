import type { FoodRow } from '@/backend/database/tables/foods'
import { sourcesOn } from '@/shared/calculations/foods/foodSources'
import type { FoodPage, FoodQuery } from '@/shared/schemas/foods/foods'
import { Service } from '@/backend/core/Service'
import type { FoodFilter, FoundFood, PageOfFoods } from '@/backend/schemas/foods/foodSearch'
import { searchKey } from '@/shared/utils/text'
import type { Profile } from '@/backend/database/tables/profiles'
import { FoodRepository } from '@/backend/repositories/foods/FoodRepository'
import { FoodSearchRepository } from '@/backend/repositories/foods/FoodSearchRepository'
import { rankFoods } from '@/backend/utils/foods/rankFoods'
import { searchWords, waysToSay } from '@/backend/utils/foods/searchWords'
import { LoggedFoodService } from '@/backend/services/diary/LoggedFoodService'

import { RecentSearchService } from './RecentSearchService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class FoodSearchService extends Service {
  private readonly search = this.scope.use(FoodSearchRepository)
  private readonly rows = this.scope.use(FoodRepository)

  private readonly recent = this.scope.use(RecentSearchService)
  private readonly loggedFoods = this.scope.use(LoggedFoodService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async list(user: Profile, query: FoodQuery): Promise<FoodPage> {
    const { q, page, pageSize, sort, source, remember, ...rest } = query
    const part = { offset: (page - 1) * pageSize, limit: pageSize + 1, byProtein: sort === 'protein' }
    const tables = [...sourcesOn(user.settings.foodSources), 'csv' as const, 'user' as const, 'recipe' as const]
    const filter = { ...rest, only: source, tables }
    const rows = searchKey(q)
      ? await this.ranked(user, q, filter, part)
      : await this.search.browse(user.id, filter, part)
    if (remember && page === 1) await this.recent.save(user.id, q)
    const items = await this.loggedFoods.withLast(user.id, rows.slice(0, pageSize))
    return { items, hasMore: rows.length > pageSize, page }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async ranked(user: Profile, q: string, filter: FoodFilter, part: PageOfFoods): Promise<FoodRow[]> {
    const { id: userId, locale } = user
    const { offset, limit, byProtein } = part
    const { key, tokens, english } = searchWords(q)
    const words = { key, english: english.join(' '), ways: tokens.map(waysToSay), locale }
    const find = async (alike: boolean): Promise<FoundFood[]> =>
      rankFoods(await this.search.matching(userId, filter, words, alike), q, { locale, byProtein })
    const exact = await find(false)
    const best = exact.length >= offset + limit ? exact : await find(true)
    const ids = best.slice(offset, offset + limit).map(({ id }) => id)
    const rows = new Map((await this.rows.visible(userId, ids)).map((row) => [row.id, row]))
    return ids.flatMap((id) => rows.get(id) ?? [])
  }
}
