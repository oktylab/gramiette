import type { EnergyConfig } from '@/config/settings/energy'
import { Service } from '@/core/Service'
import { MEASURE_KINDS } from '@/domain/body'
import { addDays } from '@/domain/days'
import { ReadingRepository } from '@/repositories/body/ReadingRepository'
import { DayRepository } from '@/repositories/days/DayRepository'
import { DiaryStatisticsRepository } from '@/repositories/diary/DiaryStatisticsRepository'
import { IntakeRepository } from '@/repositories/supplements/IntakeRepository'
import { withDoses } from '@/rules/days/countedDays'
import { type EnergyData, energyData, HISTORY_DAYS } from '@/rules/energy/energyData'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class EnergyDayService extends Service {
  private readonly days = this.scope.use(DayRepository)
  private readonly diary = this.scope.use(DiaryStatisticsRepository)
  private readonly intakes = this.scope.use(IntakeRepository)
  private readonly readings = this.scope.use(ReadingRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async read(
    userId: string,
    today: string,
    targetOn: (date: string) => number | undefined,
    cfg: EnergyConfig,
  ): Promise<EnergyData> {
    const from = addDays(today, -HISTORY_DAYS)
    const [food, doses, said, weighed, tape, creatine] = await Promise.all([
      this.diary.energyByDay(userId, from, today),
      this.intakes.energyByDay(userId, from, today),
      this.days.list(userId, from, today),
      this.readings.list(userId, ['weight'], { from, to: today }),
      this.readings.list(userId, MEASURE_KINDS, { from: '0001-01-01', to: today }),
      this.intakes.creatineDays(userId, today),
    ])
    const eaten = withDoses(food, doses)
    const weights = weighed.map(({ date, value }) => ({ date, weightKg: value }))
    return energyData({ eaten, said, weights, tape, creatine }, today, targetOn, cfg)
  }
}
