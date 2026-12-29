import type { EnergyConfig } from '@/config/settings/energy'
import { Service } from '@/core/Service'
import { MEASURE_KINDS } from '@/domain/body'
import { addDays } from '@/domain/days'
import { ReadingRepository } from '@/repositories/body/ReadingRepository'
import { DayRepository } from '@/repositories/days/DayRepository'
import { DiaryStatisticsRepository } from '@/repositories/diary/DiaryStatisticsRepository'
import { type EnergyData, energyData, HISTORY_DAYS } from '@/rules/energy/energyData'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class EnergyDayService extends Service {
  private readonly days = this.scope.use(DayRepository)
  private readonly diary = this.scope.use(DiaryStatisticsRepository)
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
    const [eaten, said, weighed, tape] = await Promise.all([
      this.diary.energyByDay(userId, from, today),
      this.days.list(userId, from, today),
      this.readings.list(userId, ['weight'], { from, to: today }),
      this.readings.list(userId, MEASURE_KINDS, { from: '0001-01-01', to: today }),
    ])
    const weights = weighed.map(({ date, value }) => ({ date, weightKg: value }))
    return energyData({ eaten, said, weights, tape }, today, targetOn, cfg)
  }
}
