import type { RingDay } from '@/contracts/rings'
import { Service } from '@/core/Service'
import { eachDate } from '@/domain/days'
import type { Profile } from '@/models/profiles'
import { DiaryStatisticsRepository } from '@/repositories/diary/DiaryStatisticsRepository'
import { IntakeRepository } from '@/repositories/supplements/IntakeRepository'
import { StackRepository } from '@/repositories/supplements/StackRepository'
import { ringDay } from '@/rules/analytics/ringDay'
import { dayOf } from '@/domain/days'
import { TargetService } from '@/services/energy/TargetService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class RingService extends Service {
  private readonly diary = this.scope.use(DiaryStatisticsRepository)
  private readonly intakes = this.scope.use(IntakeRepository)
  private readonly stack = this.scope.use(StackRepository)
  private readonly targets = this.scope.use(TargetService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async list(user: Profile, from: string, to: string): Promise<RingDay[]> {
    const [entries, intakes, stack, targetsOn] = await Promise.all([
      this.diary.lightWithLabels(user.id, from, to),
      this.intakes.list(user.id, from, to),
      this.stack.list(user.id),
      this.targets.resolver(user),
    ])
    const entriesOn = Map.groupBy(entries, ({ date }) => date)
    const intakesOn = Map.groupBy(intakes, ({ date }) => date)
    const { dayStartHour } = user.settings
    const planned = stack.map(({ item }) => ({ ...item, since: dayOf(item.createdAt, dayStartHour) }))
    return eachDate(from, to).map((date) =>
      ringDay(date, {
        entries: entriesOn.get(date) ?? [],
        doses: intakesOn.get(date) ?? [],
        stack: planned,
        targets: targetsOn(date),
      }),
    )
  }
}
