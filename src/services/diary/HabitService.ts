import { HABIT_DAYS, MOST_HABITUAL } from '@/config/diary'
import type { Food, LoggedFood } from '@/contracts/foods'
import type { FrequentFood, FrequentFoods, UsedAmount } from '@/contracts/habits'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import { addDays } from '@/domain/days'
import type { LastUse } from '@/domain/entries'
import { HabitRepository } from '@/repositories/diary/HabitRepository'
import { FoodRepository } from '@/repositories/foods/FoodRepository'
import { ServingService } from '@/services/foods/ServingService'
import { withMyServings } from '@/rules/foods/servings'
import { snapshotOfFood } from '@/rules/foods/snapshot'
import { equivalentAmount } from '@/rules/nutrients/equivalentAmount'
import { FoodService } from '@/services/foods/FoodService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How this person logs foods: what last, what most often, in which amounts.
export class HabitService extends Service {
  private readonly habits = this.scope.use(HabitRepository)
  private readonly foods = this.scope.use(FoodRepository)
  private readonly servings = this.scope.use(ServingService)
  private readonly foodService = this.scope.use(FoodService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async withLast(userId: string, foods: Food[]): Promise<LoggedFood[]> {
    const lastUses = await this.habits.lastUses(
      userId,
      'food',
      foods.map(({ id }) => id),
    )
    return foods.map((food) => ({ ...food, last: this.toLast(lastUses.get(food.id)) }))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async recent(userId: string): Promise<LoggedFood[]> {
    const used = await this.habits.recentFoods(userId, MOST_HABITUAL.foods)
    const foods = await this.foodsById(userId, used)
    return used.flatMap(({ foodId, last }) => {
      const food = foods.get(foodId)
      return food ? [{ ...food, last: this.toLast(last) }] : []
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async frequent(userId: string, { today, meal }: FrequentFoods): Promise<FrequentFood[]> {
    if (meal && !/^[a-z0-9_-]{1,32}$/.test(meal)) throw new AppError('invalid_meal', 'Unknown meal')
    const range = { from: addDays(today, -HABIT_DAYS), to: today, mealSlot: meal }
    const used = await this.habits.frequentFoods(userId, range, MOST_HABITUAL.foods)
    const foods = await this.foodsById(userId, used)
    return used.flatMap(({ foodId, times, last }) => {
      const food = foods.get(foodId)
      return food ? [{ ...food, times, last: this.toLast(last) }] : []
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The most used first, without portions that went since.
  async amounts(userId: string, foodId: string): Promise<UsedAmount[]> {
    const food = await this.foodService.get(userId, foodId)
    const snapshot = withMyServings(snapshotOfFood(food), await this.servings.list(userId, foodId))
    const used = await this.habits.amountsOf(userId, foodId)
    return used
      .filter(
        (amount) =>
          equivalentAmount(snapshot, amount) !== null ||
          (snapshot.basisUnit === 'serving' && amount.unit.startsWith('serving')),
      )
      .slice(0, MOST_HABITUAL.amounts)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Without the foods deleted since.
  private async foodsById(userId: string, used: { foodId: string }[]): Promise<Map<string, Food>> {
    const rows = await this.foods.listed(
      userId,
      used.map(({ foodId }) => foodId),
    )
    return new Map(rows.map((row) => [row.id, this.foodService.toFood(row)]))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toLast(use: LastUse | undefined): LoggedFood['last'] {
    return use ? { amount: use.amount, unit: use.unit, mealSlot: use.mealSlot } : null
  }
}
