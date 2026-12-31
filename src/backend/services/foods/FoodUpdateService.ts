import { OpenFoodFactsClient } from '@/backend/clients/openFoodFacts/OpenFoodFactsClient'
import type { Food } from '@/shared/schemas/foods/foods'
import type { FoodCheck } from '@/shared/schemas/foods/foodUpdates'
import { AppError } from '@/shared/core/errors'
import { Service } from '@/backend/core/Service'
import type { NormalizedFood } from '@/backend/schemas/foods/normalizedFood'
import { foodChanges } from '@/backend/utils/foods/foodChanges'
import { FoodService } from './FoodService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class FoodUpdateService extends Service {
  private readonly foods = this.scope.use(FoodService)
  private readonly openFoodFacts = this.scope.shared.use(OpenFoodFactsClient)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async get(userId: string, id: string): Promise<FoodCheck> {
    const food = await this.foods.get(userId, id)
    const now = await this.today(food)
    return now ? foodChanges(food, now) : { status: 'gone', changes: [] }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async apply(userId: string, id: string): Promise<Food> {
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
    return now && { ...now, sourceId }
  }
}
