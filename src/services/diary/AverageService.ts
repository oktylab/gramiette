import { HABIT_DAYS } from '@/config/diary'
import type { AverageMeal } from '@/contracts/diary'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import { addDays } from '@/domain/days'
import type { Profile } from '@/models/profiles'
import { DiaryStatisticsRepository } from '@/repositories/diary/DiaryStatisticsRepository'
import { TargetRepository } from '@/repositories/energy/TargetRepository'
import { targetsOn } from '@/rules/energy/targetsOn'
import { averageMeal } from '@/rules/meals/averageMeal'
import { mealShare } from '@/rules/meals/mealShare'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// "My average dinner", for a meal somebody forgot to track.
export class AverageService extends Service {
  private readonly statistics = this.scope.use(DiaryStatisticsRepository)
  private readonly targets = this.scope.use(TargetRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async meal({ id: userId, settings }: Profile, mealSlot: string, date: string): Promise<AverageMeal> {
    const slot = settings.mealSlots.find(({ id }) => id === mealSlot)
    if (!slot) throw new AppError('not_found', 'meal not found')
    const eaten = await this.statistics.mealBefore({ userId, mealSlot }, addDays(date, -HABIT_DAYS), date)
    const targets = targetsOn(await this.targets.list(userId), date)
    return averageMeal(eaten, mealShare(slot, settings.mealSlots), targets)
  }
}
