import type { RingDay } from '@/contracts/rings'
import { Service } from '@/core/Service'
import { eachDate } from '@/domain/days'
import type { Profile } from '@/models/profiles'
import { DiaryStatisticsRepository } from '@/repositories/diary/DiaryStatisticsRepository'
import { ringDay } from '@/rules/analytics/ringDay'
import { TargetService } from '@/services/energy/TargetService'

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
