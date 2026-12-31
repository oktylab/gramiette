import { FOODS_KEPT } from '@/backend/config/foods/foods'
import type { MyServing, ServingInput } from '@/shared/schemas/foods/servings'
import { AppError } from '@/shared/core/errors'
import { Service } from '@/backend/core/Service'
import type { FoodSnapshot, OwnServing } from '@/shared/schemas/foods/food'
import type { Food } from '@/shared/schemas/foods/foods'
import { snapshotOfFood } from '@/backend/utils/foods/snapshots'
import { withMyServings } from '@/backend/utils/foods/withMyServings'
import { KeptFoodRepository } from '@/backend/repositories/foods/KeptFoodRepository'
import { FoodService } from './FoodService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class ServingService extends Service {
  private readonly kept = this.scope.use(KeptFoodRepository)
  private readonly foods = this.scope.use(FoodService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async list(userId: string, foodId?: string): Promise<MyServing[]> {
    const rows = await this.kept.servings(userId, foodId)
    return rows.flatMap((row) => row.servings.map((serving) => this.toServing(row.foodId, serving)))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async snapshotOf(userId: string, food: Food): Promise<FoodSnapshot> {
    return withMyServings(snapshotOfFood(food), await this.list(userId, food.id))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async add(userId: string, { foodId, label, quantity, unit }: ServingInput): Promise<MyServing> {
    const food = await this.foods.get(userId, foodId)
    if (unit !== food.basisUnit && food.basisUnit !== 'serving' && !food.density)
      throw new AppError('unit_mismatch', `This food is measured by ${food.basisUnit === 'g' ? 'weight' : 'volume'}`)
    return this.transaction(async (tx) => {
      const there = (await tx.kept.servings(userId, foodId)).flatMap(({ servings }) => servings)
      const same = there.find((serving) => serving.label === label)
      if (!same && there.length >= FOODS_KEPT.ownServings)
        throw new AppError('too_many', `At most ${FOODS_KEPT.ownServings} portions per food`)
      const saved = { id: same?.id ?? crypto.randomUUID(), label, quantity, unit }
      const servings = same ? there.map((serving) => (serving === same ? saved : serving)) : [...there, saved]
      await tx.kept.putServings(userId, foodId, servings)
      return tx.toServing(foodId, saved)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  remove(userId: string, id: string): Promise<void> {
    return this.transaction(async (tx) => {
      const rows = await tx.kept.servings(userId)
      const row = tx.found(
        rows.find(({ servings }) => servings.some((serving) => serving.id === id)),
        'Portion not found',
      )
      const others = row.servings.filter((serving) => serving.id !== id)
      await tx.kept.putServings(userId, row.foodId, others)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toServing(foodId: string, { id, ...serving }: OwnServing): MyServing {
    return { id: `u-${id}`, foodId, ...serving }
  }
}
