import type { History } from '@/contracts/history'
import { Service } from '@/core/Service'
import { eachDate, monthOf, weekOf } from '@/domain/days'
import type { Profile } from '@/models/profiles'
import { ReadingRepository } from '@/repositories/body/ReadingRepository'
import { DiaryStatisticsRepository } from '@/repositories/diary/DiaryStatisticsRepository'
import { GoalRepository } from '@/repositories/energy/GoalRepository'
import { IntakeRepository } from '@/repositories/supplements/IntakeRepository'
import { averagesBy } from '@/rules/analytics/averages'
import { consistency } from '@/rules/analytics/consistency'
import { historyDay } from '@/rules/analytics/historyDay'
import { takenByIngredient } from '@/rules/analytics/takenByIngredient'
import { TargetService } from '@/services/energy/TargetService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class HistoryService extends Service {
  private readonly diary = this.scope.use(DiaryStatisticsRepository)
  private readonly goals = this.scope.use(GoalRepository)
  private readonly intakes = this.scope.use(IntakeRepository)
  private readonly targets = this.scope.use(TargetService)
  private readonly readings = this.scope.use(ReadingRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async get(user: Profile, from: string, to: string): Promise<History> {
    const [entries, intakes, targetsOn, weights, goal] = await Promise.all([
      this.diary.lightWithLabels(user.id, from, to),
      this.intakes.list(user.id, from, to),
      this.targets.resolver(user),
      this.readings.list(user.id, ['weight'], { from, to }),
      this.goals.open(user.id),
    ])
    const entriesOn = Map.groupBy(entries, ({ date }) => date)
    const intakesOn = Map.groupBy(intakes, ({ date }) => date)
    const days = eachDate(from, to).map((date) =>
      historyDay(date, entriesOn.get(date) ?? [], intakesOn.get(date) ?? [], targetsOn(date)),
    )
    return {
      from,
      to,
      days,
      weeks: averagesBy((date) => weekOf(date, user.settings.weekStart), days),
      months: averagesBy(monthOf, days),
      consistency: consistency(days),
      supplements: takenByIngredient(intakes),
      bodyWeights: weights.map(({ date, value }) => ({ date, weightKg: value })),
      weightGoalKg: goal?.targetKg ?? null,
    }
  }
}
