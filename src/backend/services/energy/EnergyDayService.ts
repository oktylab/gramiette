import { Service } from '@/backend/core/Service'
import { MEASURE_KINDS } from '@/shared/enums/body'
import { addDays } from '@/shared/utils/days'
import { ActivityRepository } from '@/backend/repositories/activity/ActivityRepository'
import { DiaryStatisticsRepository } from '@/backend/repositories/diary/DiaryStatisticsRepository'
import { RecordRepository } from '@/backend/repositories/profile/RecordRepository'
import { burnedOn } from '@/shared/calculations/activity/way/activityKcal'
import { weightOn } from '@/shared/calculations/body/weight'
import { ENERGY_DAYS } from '@/backend/config/energy/energyDays'
import type { EnergyFacts } from '@/backend/utils/energy/energyData'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class EnergyDayService extends Service {
  private readonly activities = this.scope.use(ActivityRepository)
  private readonly diary = this.scope.use(DiaryStatisticsRepository)
  private readonly records = this.scope.use(RecordRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async get(userId: string, today: string): Promise<EnergyFacts> {
    const from = addDays(today, -ENERGY_DAYS.back)
    const [eaten, said, weighed, tape, lines] = await Promise.all([
      this.diary.energyByDay(userId, from, today),
      this.records.list(userId, ['day'], { from, to: today }),
      this.records.list(userId, ['weight'], { from, to: today }),
      this.records.list(userId, MEASURE_KINDS, { from: '0001-01-01', to: today }),
      this.activities.list(userId, { from, to: today }),
    ])
    const weights = weighed.map(({ date, value }) => ({ date, weightKg: value }))
    const done = lines.flatMap(({ date, data }) => {
      const kg = weightOn(weighed, date)
      return kg === null ? [] : [{ date, ...burnedOn(data, kg) }]
    })
    return { eaten, said, weights, tape, done }
  }
}
