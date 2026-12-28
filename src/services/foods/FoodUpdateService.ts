import { OpenFoodFactsClient } from '@/clients/openFoodFacts/OpenFoodFactsClient'
import type { Food } from '@/contracts/foods'
import type { FoodCheck } from '@/contracts/foodUpdates'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import type { NormalizedFood } from '@/domain/food'
import { foodChanges } from '@/rules/foods/foodChanges'
import { FoodService } from './FoodService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Recipes change, and so do typing errors. Days already logged keep their own numbers.
export class FoodUpdateService extends Service {
  private readonly foods = this.scope.use(FoodService)
  private readonly openFoodFacts = this.scope.shared.use(OpenFoodFactsClient)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // What saving it would change. Nothing is saved.
  async check(userId: string, id: string): Promise<FoodCheck> {
    const food = await this.foods.get(userId, id)
    const now = await this.today(food)
    return now ? foodChanges(food, now) : { status: 'gone', changes: [] }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async save(userId: string, id: string): Promise<Food> {
    const now = await this.today(await this.foods.get(userId, id))
    if (!now) throw new AppError('gone', 'Open Food Facts no longer has this product')
    await this.foods.save([now])
    return this.foods.get(userId, id)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async today({ source, sourceId }: Food): Promise<NormalizedFood | null> {
    if (source !== 'off') throw new AppError('not_refreshable', 'Only foods from Open Food Facts can be checked again')
    const now = await this.openFoodFacts.product(sourceId)
    // the same record, even if its number comes back written another way
    return now && { ...now, sourceId }
  }
}
