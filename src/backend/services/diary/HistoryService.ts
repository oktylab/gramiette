import type { FirstDays, History } from '@/shared/schemas/diary/history'
import { Service } from '@/backend/core/Service'
import { eachDate, monthOf } from '@/shared/utils/days'
import { weekOf } from '@/shared/utils/weeks'
import type { Profile } from '@/backend/database/tables/profiles'
import { DiaryStatisticsRepository } from '@/backend/repositories/diary/DiaryStatisticsRepository'
import { RecordRepository } from '@/backend/repositories/profile/RecordRepository'
import { averagesBy, consistency, historyDay } from '@/backend/utils/diary/history'
import { TargetService } from '@/backend/services/energy/TargetService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class HistoryService extends Service {
  private readonly diary = this.scope.use(DiaryStatisticsRepository)
  private readonly records = this.scope.use(RecordRepository)
  private readonly targets = this.scope.use(TargetService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async start(user: Profile): Promise<FirstDays> {
    const [food, weight] = await Promise.all([this.diary.firstDay(user.id), this.records.first(user.id, 'weight')])
    return { food, weight: weight?.date ?? null }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async get(user: Profile, from: string, to: string): Promise<History> {
    const [entries, targetsOn, weights, goal] = await Promise.all([
      this.diary.lightWithLabels(user.id, from, to),
      this.targets.resolver(user),
      this.records.list(user.id, ['weight'], { from, to }),
      this.records.latest(user.id, 'goal'),
    ])
    const entriesOn = Map.groupBy(entries, ({ date }) => date)
    const days = eachDate(from, to).map((date) => historyDay(date, entriesOn.get(date) ?? [], targetsOn(date)))
    return {
      from,
      to,
      days,
      weeks: averagesBy((date) => weekOf(date, user.settings.weekStart), days),
      months: averagesBy(monthOf, days),
      consistency: consistency(days),
      bodyWeights: weights.map(({ date, value }) => ({ date, weightKg: value })),
      weightGoalKg: goal?.targetKg ?? null,
    }
  }
}
