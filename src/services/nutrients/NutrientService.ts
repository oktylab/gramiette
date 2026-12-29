import { energyConfig } from '@/config/settings/energy'
import type { NutrientHistory, NutrientReport } from '@/contracts/nutrients'
import { Service } from '@/core/Service'
import { DRI_CODES, type DriCode, unitOf } from '@/domain/nutrients'
import type { Profile } from '@/models/profiles'
import { DayRepository } from '@/repositories/days/DayRepository'
import { DiaryStatisticsRepository } from '@/repositories/diary/DiaryStatisticsRepository'
import { TargetRepository } from '@/repositories/energy/TargetRepository'
import { targetsOn } from '@/rules/energy/targetsOn'
import { finishedDays, type Range, withRunUp } from '@/rules/nutrients/finishedDays'
import { nutrientDays } from '@/rules/nutrients/nutrientDays'
import { judgedFrom, nutrientItem } from '@/rules/nutrients/nutrientItem'
import { ReferencePersonService } from './ReferencePersonService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class NutrientService extends Service {
  private readonly days = this.scope.use(DayRepository)
  private readonly diary = this.scope.use(DiaryStatisticsRepository)
  private readonly people = this.scope.use(ReferencePersonService)
  private readonly targets = this.scope.use(TargetRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async history(user: Profile, code: DriCode, range: Range, today: string): Promise<NutrientHistory> {
    const [logged, finished] = await Promise.all([
      this.diary.light(user.id, range.from, range.to),
      this.finished(user, range, today),
    ])
    return {
      code,
      unit: unitOf(code),
      ...range,
      days: nutrientDays(code, logged, finished, range),
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async report(user: Profile, { from, to }: Range, today: string): Promise<NutrientReport> {
    const starts = DRI_CODES.map((code) => judgedFrom(code, { from, to }))
    const judged = { from: starts.reduce((a, b) => (a < b ? a : b)), to }
    const [{ standard, missing }, logged, finished] = await Promise.all([
      this.people.on(user, to),
      this.diary.light(user.id, judged.from, judged.to),
      this.finished(user, judged, today),
    ])
    const loggedDays = new Set(logged.filter(({ date }) => date >= from).map(({ date }) => date))
    const finishedInRange = new Set([...finished].filter((date) => date >= from))
    // no finished day in the range: the days there are, still better than an empty screen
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
  private async finished(user: Profile, range: Range, today: string): Promise<Set<string>> {
    const { from, to } = withRunUp(range)
    const [eaten, said, targets] = await Promise.all([
      this.diary.energyByDay(user.id, from, to),
      this.days.list(user.id, from, to),
      this.targets.list(user.id),
    ])
    const { lowDayShare } = energyConfig(user.settings.energyModel)
    const targetOn = (date: string): number | undefined => targetsOn(targets, date)?.energy
    return finishedDays({ eaten, said }, { from: range.from, today }, lowDayShare, targetOn)
  }
}
