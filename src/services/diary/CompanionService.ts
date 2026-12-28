import { HABIT_DAYS } from '@/config/diary'
import type { Companion } from '@/contracts/diary'
import { Service } from '@/core/Service'
import { addDays } from '@/domain/days'
import type { LightEntry } from '@/domain/entries'
import { DiaryStatisticsRepository } from '@/repositories/diary/DiaryStatisticsRepository'
import { FoodRepository } from '@/repositories/foods/FoodRepository'
import { companionsOf } from '@/rules/meals/companions'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class CompanionService extends Service {
  private readonly statistics = this.scope.use(DiaryStatisticsRepository)
  private readonly foods = this.scope.use(FoodRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // By meal of that day.
  async list(userId: string, date: string): Promise<Record<string, Companion[]>> {
    const today = this.foodsOf(await this.statistics.light(userId, date, date))
    if (today.length === 0) return {}
    const past = await this.statistics.light(userId, addDays(date, -HABIT_DAYS), addDays(date, -1))
    return this.withPictures(companionsOf(today, this.foodsOf(past)))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async withPictures(meals: ReturnType<typeof companionsOf>): Promise<Record<string, Companion[]>> {
    const pictures = await this.foods.picturesOf(
      Object.values(meals).flatMap((usual) => usual.map(({ foodId }) => foodId)),
    )
    const pictured = (usual: Omit<Companion, 'imageUrl' | 'icon'>[]): Companion[] =>
      usual.flatMap((food) => {
        const { imageUrl = null, icon } = pictures.find(({ id }) => id === food.foodId) ?? {}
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
