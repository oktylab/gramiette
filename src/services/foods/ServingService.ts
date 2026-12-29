import { OWN_SERVINGS_PER_FOOD } from '@/config/foods'
import type { MyServing, ServingInput } from '@/contracts/servings'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import type { OwnServing } from '@/domain/food'
import { KeptFoodRepository } from '@/repositories/foods/KeptFoodRepository'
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
  async save(userId: string, { foodId, label, quantity, unit }: ServingInput): Promise<MyServing> {
    const food = await this.foods.get(userId, foodId)
    if (unit !== food.basisUnit && food.basisUnit !== 'serving' && !food.density)
      throw new AppError('unit_mismatch', `This food is measured by ${food.basisUnit === 'g' ? 'weight' : 'volume'}`)
    return this.transaction(async (tx) => {
      const there = (await tx.kept.servings(userId, foodId)).flatMap(({ servings }) => servings)
      // the same name again is a new size of the same thing: "my bowl" got bigger
      const same = there.find((serving) => serving.label === label)
      if (!same && there.length >= OWN_SERVINGS_PER_FOOD)
        throw new AppError('too_many', `At most ${OWN_SERVINGS_PER_FOOD} portions per food`)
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
      const row = (await tx.kept.servings(userId)).find(({ servings }) => servings.some((serving) => serving.id === id))
      if (!row) throw new AppError('not_found', 'Portion not found')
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
