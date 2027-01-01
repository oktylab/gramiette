import { LOGGED_FOODS } from '@/backend/config/diary/loggedFoods'
import type { AverageMeal } from '@/shared/schemas/diary/diary'

import { Service } from '@/backend/core/Service'
import { addDays } from '@/shared/utils/days'
import type { Profile } from '@/backend/database/tables/profiles'
import { DiaryStatisticsRepository } from '@/backend/repositories/diary/DiaryStatisticsRepository'
import { TargetService } from '@/backend/services/energy/TargetService'
import { targetsOn } from '@/shared/calculations/energy/dayTargets'
import { averageMeal, mealShare } from '@/backend/utils/diary/averageMeal'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class AverageService extends Service {
  private readonly statistics = this.scope.use(DiaryStatisticsRepository)
  private readonly targets = this.scope.use(TargetService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async meal({ id: userId, settings }: Profile, mealSlot: string, date: string): Promise<AverageMeal> {
    const slot = this.found(
      settings.mealSlots.find(({ id }) => id === mealSlot),
      'meal not found',
    )
    const eaten = await this.statistics.mealBefore({ userId, mealSlot }, addDays(date, -LOGGED_FOODS.days), date)
    const targets = targetsOn(await this.targets.list(userId), date)
    return averageMeal(eaten, mealShare(slot, settings.mealSlots), targets)
  }
}
