import { LastSearches } from '@/clients/openFoodFacts/LastSearches'
import { ProductSearchClient } from '@/clients/openFoodFacts/ProductSearchClient'
import { sourcesOn } from '@/config/foodSources'
import { PRODUCT_SEARCH } from '@/config/providers'
import type { Food } from '@/contracts/foods'
import type { ProductSearch } from '@/contracts/products'
import { Service } from '@/core/Service'
import type { Profile } from '@/models/profiles'
import { FoodRepository } from '@/repositories/foods/FoodRepository'
import { bestProducts } from '@/rules/foods/bestProducts'
import { FoodService } from './FoodService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What is found is stored on the phone, so it can be opened and logged and works offline from then on. It goes again if
// nothing comes of it.
export class ProductService extends Service {
  private readonly foods = this.scope.use(FoodRepository)
  private readonly foodService = this.scope.use(FoodService)
  private readonly outside = this.scope.shared.use(ProductSearchClient)
  private readonly last = this.scope.shared.use(LastSearches)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async list({ id: userId, settings }: Profile, { q, again }: ProductSearch): Promise<Food[]> {
    this.outside.stop()
    if (!sourcesOn(settings.foodSources).includes('off')) return []
    const country = settings.offCountry
    const words = `${country ?? ''}|${q.toLowerCase().replace(/\s+/g, ' ')}`
    const known = again ? null : this.last.get(words)
    if (known) return this.stored(userId, known)

    const best = bestProducts(await this.outside.find(q, again), q, country, PRODUCT_SEARCH.shown)
    const codes = best.map(({ sourceId }) => sourceId)
    // a search knows less than the label: what the phone has whole is not written over
    const whole = new Set(await this.foods.wholeOnes('off', codes))
    await this.foodService.save(
      best.filter(({ qualityFlags, sourceId }) => !qualityFlags.includes('partial') || !whole.has(sourceId)),
    )
    for (const { sourceId, countries = [] } of best)
      if (whole.has(sourceId) && countries.length) await this.foods.tellCountries('off', sourceId, countries)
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
