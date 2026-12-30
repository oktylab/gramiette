import type { EnergyConfig } from '@/config/settings/energy'
import { Service } from '@/core/Service'
import { MEASURE_KINDS } from '@/domain/body'
import { addDays } from '@/domain/days'
import { ActivityRepository } from '@/repositories/activity/ActivityRepository'
import { ReadingRepository } from '@/repositories/body/ReadingRepository'
import { DayRepository } from '@/repositories/days/DayRepository'
import { DiaryStatisticsRepository } from '@/repositories/diary/DiaryStatisticsRepository'
import { burnedOn } from '@/rules/activity/activityKcal'
import { weightOn } from '@/rules/body/weightOn'
import { energyData, type EnergyData, HISTORY_DAYS } from '@/rules/energy/estimate/energyData'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class EnergyDayService extends Service {
  private readonly activities = this.scope.use(ActivityRepository)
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
    const [eaten, said, weighed, tape, lines] = await Promise.all([
      this.diary.energyByDay(userId, from, today),
      this.days.list(userId, from, today),
      this.readings.list(userId, ['weight'], { from, to: today }),
      this.readings.list(userId, MEASURE_KINDS, { from: '0001-01-01', to: today }),
      this.activities.list(userId, { from, to: today }),
    ])
    const weights = weighed.map(({ date, value }) => ({ date, weightKg: value }))
    const done = lines.flatMap(({ date, kind, stretches }) => {
      const kg = weightOn(weighed, date)
      return kg === null || !stretches ? [] : [{ date, ...burnedOn({ kind, stretches }, kg) }]
    })
    return energyData({ eaten, said, weights, tape, done }, today, targetOn, cfg)
  }
}
