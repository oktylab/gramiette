import type { RingDay } from '@/shared/schemas/diary/rings'
import { Service } from '@/backend/core/Service'
import { eachDate } from '@/shared/utils/days'
import type { Profile } from '@/backend/database/tables/profiles'
import { DiaryStatisticsRepository } from '@/backend/repositories/diary/DiaryStatisticsRepository'
import { ringDay } from '@/backend/utils/diary/ringDay'
import { TargetService } from '@/backend/services/energy/TargetService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class RingService extends Service {
  private readonly diary = this.scope.use(DiaryStatisticsRepository)
  private readonly targets = this.scope.use(TargetService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async list(user: Profile, from: string, to: string): Promise<RingDay[]> {
    const [entries, targetsOn] = await Promise.all([
      this.diary.lightWithLabels(user.id, from, to),
      this.targets.resolver(user),
    ])
    const entriesOn = Map.groupBy(entries, ({ date }) => date)
    return eachDate(from, to).map((date) => ringDay(date, entriesOn.get(date) ?? [], targetsOn(date)))
  }
}
