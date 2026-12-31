import type { ProductSearchInput } from '@/shared/schemas/foods/products'
import { ProductSearchClient } from '@/backend/clients/openFoodFacts/ProductSearchClient'
import { sourcesOn } from '@/shared/calculations/foods/foodSources'
import { PRODUCT_SEARCH } from '@/backend/config/foods/providers'
import type { Food } from '@/shared/schemas/foods/foods'
import { Service } from '@/backend/core/Service'
import type { Profile } from '@/backend/database/tables/profiles'
import { FoodRepository } from '@/backend/repositories/foods/FoodRepository'
import { bestProducts } from '@/backend/utils/foods/bestProducts'
import { FoodService } from './FoodService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class ProductService extends Service {
  private readonly foods = this.scope.use(FoodRepository)
  private readonly foodService = this.scope.use(FoodService)
  private readonly outside = this.scope.shared.use(ProductSearchClient)
  private readonly last = this.scope.shared.kept<string[]>(PRODUCT_SEARCH.kept)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async search({ id: userId, settings }: Profile, { q, again }: ProductSearchInput): Promise<Food[]> {
    this.outside.stop()
    if (!sourcesOn(settings.foodSources).includes('off')) return []
    const country = settings.offCountry
    const words = `${country ?? ''}|${q.toLowerCase().replace(/\s+/g, ' ')}`
    const known = again ? null : this.last.get(words)
    if (known) return this.stored(userId, known)

    const best = bestProducts(await this.outside.find(q, again), q, country, PRODUCT_SEARCH.shown)
    const codes = best.map(({ sourceId }) => sourceId)
    const whole = await this.foods.wholeOnes('off', codes)
    await this.foodService.save(
      best.filter(({ qualityFlags, sourceId }) => !qualityFlags.includes('partial') || !whole.has(sourceId)),
    )
    for (const { sourceId, countries = [] } of best) {
      const there = whole.get(sourceId)
      if (there?.countries.length === 0 && countries.length) await this.foods.change(there.id, { countries })
    }
    this.last.set(words, codes)
    return this.stored(userId, codes)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async stored(userId: string, codes: string[]): Promise<Food[]> {
    const here = new Map((await this.foods.listedOf(userId, 'off', codes)).map((food) => [food.sourceId, food]))
    return codes.flatMap((code) => {
      const food = here.get(code)
      return food ? this.foodService.toFood(food) : []
    })
  }
}
