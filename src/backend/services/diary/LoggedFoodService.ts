import { LOGGED_FOODS } from '@/backend/config/diary/loggedFoods'
import type { Food, LoggedFood, LastUse } from '@/shared/schemas/foods/foods'
import type { FrequentFood, FrequentFoods, UsedAmount } from '@/shared/schemas/diary/loggedFoods'
import type { FoodRow } from '@/backend/database/tables/foods'
import { Service } from '@/backend/core/Service'
import { addDays } from '@/shared/utils/days'
import { LoggedFoodRepository } from '@/backend/repositories/diary/LoggedFoodRepository'
import { FoodRepository } from '@/backend/repositories/foods/FoodRepository'
import { equivalentAmount } from '@/shared/calculations/foods/measure'

import { FoodService } from '@/backend/services/foods/FoodService'
import { ServingService } from '@/backend/services/foods/ServingService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class LoggedFoodService extends Service {
  private readonly loggedFoods = this.scope.use(LoggedFoodRepository)
  private readonly foods = this.scope.use(FoodRepository)
  private readonly servings = this.scope.use(ServingService)
  private readonly foodService = this.scope.use(FoodService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async withLast(userId: string, rows: FoodRow[]): Promise<LoggedFood[]> {
    const idsOf = (some: FoodRow[]): string[] => some.map(({ id }) => id)
    const asOne = await this.loggedFoods.lastUses(userId, 'foodId', idsOf(rows))
    const inParts = await this.loggedFoods.lastUses(userId, 'partOf', idsOf(rows.filter(({ recipe }) => recipe)))
    return rows.map((row) => ({
      ...this.foodService.toFood(row),
      last: this.toLast(row, [asOne.get(row.id), inParts.get(row.id)]),
    }))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async recent(userId: string): Promise<LoggedFood[]> {
    const used = await this.loggedFoods.recentFoods(userId, LOGGED_FOODS.foods)
    const foods = await this.foodsById(userId, used)
    return used.flatMap(({ foodId, last }) => {
      const food = foods.get(foodId)
      return food ? [{ ...food, last: this.toLast(food, [last]) }] : []
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async frequent(userId: string, { today, meal }: FrequentFoods): Promise<FrequentFood[]> {
    const range = { from: addDays(today, -LOGGED_FOODS.days), to: today, mealSlot: meal }
    const used = await this.loggedFoods.frequentFoods(userId, range, LOGGED_FOODS.foods)
    const foods = await this.foodsById(userId, used)
    return used.flatMap(({ foodId, times, last }) => {
      const food = foods.get(foodId)
      return food ? [{ ...food, times, last: this.toLast(food, [last]) }] : []
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async amounts(userId: string, foodId: string): Promise<UsedAmount[]> {
    const snapshot = await this.servings.snapshotOf(userId, await this.foodService.get(userId, foodId))
    const used = await this.loggedFoods.amountsOf(userId, foodId)
    return used
      .filter(
        (amount) =>
          equivalentAmount(snapshot, amount) !== null ||
          (snapshot.basisUnit === 'serving' && amount.unit.startsWith('serving')),
      )
      .slice(0, LOGGED_FOODS.amounts)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async foodsById(userId: string, used: { foodId: string }[]): Promise<Map<string, Food>> {
    const rows = await this.foods.listed(
      userId,
      used.map(({ foodId }) => foodId),
    )
    return new Map(rows.map((row) => [row.id, this.foodService.toFood(row)]))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toLast({ recipe }: Pick<Food, 'recipe'>, uses: (LastUse | undefined)[]): LoggedFood['last'] {
    const [last] = uses.filter((use) => use !== undefined).sort((a, b) => b.at.localeCompare(a.at))
    if (!last) return null
    const { amount, unit, mealSlot } = last
    return recipe ? { amount: 1, unit: 'serving:portion', mealSlot } : { amount, unit, mealSlot }
  }
}
