import { GOOD_WEEK_DAYS, WEEK_SUMMARY_DAYS } from '@/config/reminders'
import type { PlannedReminder } from '@/contracts/reminders'
import { Service } from '@/core/Service'
import { addDays } from '@/domain/days'
import { sum } from '@/domain/numbers'
import type { Reminder, WeekSummary } from '@/domain/reminders'
import { kcalToKj, VOLUME_UNITS } from '@/domain/units'
import { translator } from '@/i18n'
import { intlLocale } from '@/i18n/locales'
import type { Profile } from '@/models/profiles'
import { ReadingRepository } from '@/repositories/body/ReadingRepository'
import { DiaryStatisticsRepository } from '@/repositories/diary/DiaryStatisticsRepository'
import { dayOf } from '@/domain/days'
import { type DayState, planReminders, type ReminderState } from '@/rules/days/planReminders'
import { DRINKS_SLOT, waterMl } from '@/rules/meals/water'
import { TargetService } from '@/services/energy/TargetService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What the phone is told to show in the coming days.
export class ReminderService extends Service {
  private readonly diary = this.scope.use(DiaryStatisticsRepository)
  private readonly readings = this.scope.use(ReadingRepository)
  private readonly targets = this.scope.use(TargetService)

  private readonly lastDay = '9999-12-31'

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async plan(user: Profile): Promise<PlannedReminder[]> {
    const { settings } = user
    const now = new Date()
    const today = dayOf(now, settings.dayStartHour)
    const day = await this.dayStates(user, addDays(today, -WEEK_SUMMARY_DAYS))
    return planReminders({ settings, day }, now).map((reminder) => ({
      at: reminder.at.toISOString(),
      kind: reminder.kind,
      ...this.text(user, reminder),
    }))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async dayStates(user: Profile, from: string): Promise<ReminderState['day']> {
    const entries = await this.diary.lightWithLabels(user.id, from, this.lastDay)
    const weights = await this.readings.list(user.id, ['weight'], { from, to: this.lastDay })
    const targetOn = await this.targets.resolver(user)
    const byDate = Map.groupBy(entries, ({ date }) => date)
    const weighed = new Set(weights.map(({ date }) => date))
    return (date): DayState => {
      const eaten = byDate.get(date) ?? []
      const sumOf = (code: 'energy' | 'protein'): number | null =>
        eaten.some(({ nutrients }) => nutrients[code] !== undefined)
          ? sum(eaten.map(({ nutrients }) => nutrients[code] ?? 0))
          : null
      return {
        logged: eaten.length > 0,
        hasFood: eaten.some(({ mealSlot }) => mealSlot !== DRINKS_SLOT),
        meals: new Set(eaten.map(({ mealSlot }) => mealSlot)),
        weighed: weighed.has(date),
        drankMl: Math.round(sum(eaten.map(waterMl))),
        kcal: sumOf('energy'),
        protein: sumOf('protein'),
        target: targetOn(date),
      }
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private text(user: Profile, reminder: Reminder): { title: string; body: string } {
    const t = translator(user.locale)
    switch (reminder.kind) {
      case 'water': {
        const drank = this.volume(user, reminder.drankMl)
        return {
          title: t('push.water.title'),
          body: t('push.water.body', { drank, goal: this.volume(user, reminder.goalMl) }),
        }
      }
      case 'log':
        return { title: t('push.log.title'), body: t('push.log.body') }
      case 'meal':
        return { title: reminder.meal, body: t('push.log.body') }
      case 'weigh':
        return { title: t('push.weigh.title'), body: t('push.weigh.body') }
      case 'protein':
        return { title: t('push.protein.title'), body: t('push.protein.body', { g: reminder.gap }) }
      case 'week':
        return this.weekText(user, reminder.summary)
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private weekText(
    user: Profile,
    { logged, of, avgKcal, proteinHit, proteinDays }: WeekSummary,
  ): { title: string; body: string } {
    const t = translator(user.locale)
    const parts = [t('push.week.logged', { n: logged, of })]
    if (avgKcal !== null) parts.push(t('push.week.avg', { energy: this.energy(user, avgKcal) }))
    if (proteinDays > 0) parts.push(t('push.week.protein', { n: proteinHit }))
    return { title: t(logged >= GOOD_WEEK_DAYS ? 'push.week.titleGood' : 'push.week.title'), body: parts.join(' · ') }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private volume({ locale, unitSystem }: Profile, ml: number): string {
    if (unitSystem === 'imperial') return `${Math.round(ml / VOLUME_UNITS.fl_oz)} fl oz`
    const oneDigit = { minimumFractionDigits: 1, maximumFractionDigits: 1 }
    return `${(ml / VOLUME_UNITS.l).toLocaleString(intlLocale(locale), oneDigit)} l`
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private energy({ locale, energyUnit }: Profile, kcal: number): string {
    const isKj = energyUnit === 'kj'
    const value = Math.round(isKj ? kcalToKj(kcal) : kcal).toLocaleString(intlLocale(locale))
    return `${value} ${isKj ? 'kJ' : 'kcal'}`
  }
}
