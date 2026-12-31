import { LOGGED_FOODS } from '@/backend/config/diary/loggedFoods'
import type { LightEntry } from '@/backend/schemas/diary/lightEntry'
import type { Companion, Companions } from '@/shared/schemas/diary/diary'
import { Service } from '@/backend/core/Service'
import { addDays } from '@/shared/utils/days'
import { DiaryStatisticsRepository } from '@/backend/repositories/diary/DiaryStatisticsRepository'
import { FoodRepository } from '@/backend/repositories/foods/FoodRepository'
import { companionsOf } from '@/backend/utils/diary/companions'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class CompanionService extends Service {
  private readonly statistics = this.scope.use(DiaryStatisticsRepository)
  private readonly foods = this.scope.use(FoodRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async list(userId: string, date: string): Promise<Companions> {
    const today = this.foodsOf(await this.statistics.light(userId, date, date))
    if (today.length === 0) return {}
    const past = await this.statistics.light(userId, addDays(date, -LOGGED_FOODS.days), addDays(date, -1))
    return this.withPictures(companionsOf(today, this.foodsOf(past)))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async withPictures(meals: ReturnType<typeof companionsOf>): Promise<Companions> {
    const pictures = await this.foods.picturesOf(
      Object.values(meals).flatMap((usual) => usual.map(({ foodId }) => foodId)),
    )
    const pictured = (usual: Omit<Companion, 'imageUrl' | 'icon'>[]): Companion[] =>
      usual.flatMap((food) => {
        const { imageUrl = null, icon } = pictures.get(food.foodId) ?? {}
        return icon ? [{ ...food, imageUrl, icon }] : []
      })
    return Object.fromEntries(Object.entries(meals).map(([meal, usual]) => [meal, pictured(usual)]))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private foodsOf(entries: LightEntry[]): (LightEntry & { foodId: string })[] {
    return entries.flatMap(({ foodId, ...entry }) => (foodId ? [{ ...entry, foodId }] : []))
  }
}
