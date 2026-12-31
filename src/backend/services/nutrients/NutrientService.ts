import type { DayRange } from '@/shared/schemas/profile/fields'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import type { NutrientHistory, NutrientReport } from '@/shared/schemas/nutrients/nutrients'
import { Service } from '@/backend/core/Service'
import { DRI_CODES, type DriCode } from '@/shared/enums/nutrients'
import { unitOfNutrient } from '@/shared/calculations/nutrients/nutrientMap'
import type { Profile } from '@/backend/database/tables/profiles'
import { DiaryStatisticsRepository } from '@/backend/repositories/diary/DiaryStatisticsRepository'
import { RecordRepository } from '@/backend/repositories/profile/RecordRepository'
import { targetsOn } from '@/shared/calculations/energy/dayTargets'
import { finishedDays, nutrientDays, withRunUp } from '@/backend/utils/nutrients/nutrientDays'
import { judgedFrom, nutrientItem } from '@/backend/utils/nutrients/nutrientItem'
import { TargetService } from '@/backend/services/energy/TargetService'
import { ReferencePersonService } from './ReferencePersonService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class NutrientService extends Service {
  private readonly diary = this.scope.use(DiaryStatisticsRepository)
  private readonly people = this.scope.use(ReferencePersonService)
  private readonly records = this.scope.use(RecordRepository)
  private readonly targets = this.scope.use(TargetService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async history(user: Profile, code: DriCode, range: DayRange, today: string): Promise<NutrientHistory> {
    const [logged, finished] = await Promise.all([
      this.diary.light(user.id, range.from, range.to),
      this.finished(user, range, today),
    ])
    return {
      code,
      unit: unitOfNutrient(code),
      ...range,
      days: nutrientDays(code, logged, finished, range),
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async report(user: Profile, { from, to }: DayRange, today: string): Promise<NutrientReport> {
    const starts = DRI_CODES.map((code) => judgedFrom(code, { from, to }))
    const judged = { from: starts.reduce((a, b) => (a < b ? a : b)), to }
    const [{ standard, missing }, logged, finished] = await Promise.all([
      this.people.on(user, to),
      this.diary.light(user.id, judged.from, judged.to),
      this.finished(user, judged, today),
    ])
    const loggedDays = new Set(logged.filter(({ date }) => date >= from).map(({ date }) => date))
    const finishedInRange = new Set([...finished].filter((date) => date >= from))
    const shown = finishedInRange.size ? finishedInRange : loggedDays
    const period = { from, to, shown, finished }
    const { sex, age, lifeStage } = standard.person
    return {
      from,
      to,
      days: shown.size,
      loggedDays: loggedDays.size,
      finishedDays: finishedInRange.size,
      sex,
      age,
      lifeStage: lifeStage ?? 'none',
      system: standard.system,
      missing,
      items: DRI_CODES.flatMap((code) => nutrientItem(code, logged, period, standard) ?? []),
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async finished(user: Profile, range: DayRange, today: string): Promise<Set<string>> {
    const { from, to } = withRunUp(range)
    const [eaten, said, targets] = await Promise.all([
      this.diary.energyByDay(user.id, from, to),
      this.records.list(user.id, ['day'], { from, to }),
      this.targets.list(user.id),
    ])
    const { lowDayShare } = energyConfig(user.settings.energyModel)
    const targetOn = (date: string): number | undefined => targetsOn(targets, date)?.energy
    return finishedDays({ eaten, said }, { from: range.from, today }, lowDayShare, targetOn)
  }
}
