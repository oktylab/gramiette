import type { EnergyConfig } from '@/config/settings/energy'
import { Service } from '@/core/Service'
import { addDays } from '@/domain/days'
import { MeasurementRepository } from '@/repositories/body/MeasurementRepository'
import { WeightRepository } from '@/repositories/body/WeightRepository'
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
  private readonly measurements = this.scope.use(MeasurementRepository)
  private readonly weights = this.scope.use(WeightRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async read(
    userId: string,
    today: string,
    targetOn: (date: string) => number | undefined,
    cfg: EnergyConfig,
  ): Promise<EnergyData> {
    const from = addDays(today, -HISTORY_DAYS)
    const [food, doses, said, weights, tape, creatine] = await Promise.all([
      this.diary.energyByDay(userId, from, today),
      this.intakes.energyByDay(userId, from, today),
      this.days.list(userId, from, today),
      this.weights.list(userId, from, today),
      this.measurements.list(userId, '0001-01-01', today),
      this.intakes.creatineDays(userId, today),
    ])
    const eaten = withDoses(food, doses)
    return energyData({ eaten, said, weights, tape, creatine }, today, targetOn, cfg)
  }
}
