import { sourcesOn } from '@/config/foodSources'
import type { FoodPage, FoodQuery } from '@/contracts/foods'
import { Service } from '@/core/Service'
import type { FoodFilter, FoundFood, PageOfFoods } from '@/domain/foodSearch'
import { searchKey } from '@/domain/searchKey'
import type { Food } from '@/models/foods'
import type { Profile } from '@/models/profiles'
import { FoodRepository } from '@/repositories/foods/FoodRepository'
import { FoodSearchRepository } from '@/repositories/foods/FoodSearchRepository'
import { rankFoods } from '@/rules/foods/rankFoods'
import { searchWords, waysToSay } from '@/rules/foods/searchWords'
import { HabitService } from '@/services/diary/HabitService'
import { FoodService } from './FoodService'
import { RecentSearchService } from './RecentSearchService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class FoodSearchService extends Service {
  private readonly found = this.scope.use(FoodSearchRepository)
  private readonly rows = this.scope.use(FoodRepository)
  private readonly foods = this.scope.use(FoodService)
  private readonly recent = this.scope.use(RecentSearchService)
  private readonly habits = this.scope.use(HabitService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async list(user: Profile, query: FoodQuery): Promise<FoodPage> {
    const { q, page, pageSize, sort, source, remember, ...rest } = query
    // one more than asked for tells whether there is a next page
    const part = { offset: (page - 1) * pageSize, limit: pageSize + 1, byProtein: sort === 'protein' }
    const tables = [...sourcesOn(user.settings.foodSources), 'csv' as const, 'user' as const]
    const filter = { ...rest, only: source, tables }
    const rows = searchKey(q)
      ? await this.ranked(user, q, filter, part)
      : await this.found.browse(user.id, filter, part)
    if (remember && page === 1) await this.recent.save(user.id, q)
    const items = rows.slice(0, pageSize).map((row) => this.foods.toFood(row))
    return { items: await this.habits.withLast(user.id, items), hasMore: rows.length > pageSize, page }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async ranked(user: Profile, q: string, filter: FoodFilter, part: PageOfFoods): Promise<Food[]> {
    const { id: userId, locale } = user
    const { offset, limit, byProtein } = part
    const { key, tokens, english } = searchWords(q)
    const words = { key, english: english.join(' '), ways: tokens.map(waysToSay), locale }
    const find = async (alike: boolean): Promise<FoundFood[]> =>
      rankFoods(await this.found.matching(userId, filter, words, alike), q, { locale, byProtein })
    // what only sounds alike takes most of the time and comes after everything else
    const exact = await find(false)
    const best = exact.length >= offset + limit ? exact : await find(true)
    const ids = best.slice(offset, offset + limit).map(({ id }) => id)
    const rows = new Map((await this.rows.visible(userId, ids)).map((row) => [row.id, row]))
    return ids.flatMap((id) => rows.get(id) ?? [])
  }
}
