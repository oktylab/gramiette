import type { PlannedReminder } from '@/contracts/reminders'
import { Service } from '@/core/Service'
import { sum } from '@/domain/numbers'
import type { Reminder } from '@/domain/reminders'
import { VOLUME_UNITS } from '@/domain/units'
import { translator } from '@/i18n'
import { intlLocale } from '@/i18n/locales'
import type { Profile } from '@/models/profiles'
import { ReadingRepository } from '@/repositories/body/ReadingRepository'
import { DiaryStatisticsRepository } from '@/repositories/diary/DiaryStatisticsRepository'
import { dayOf } from '@/domain/days'
import { type DayState, planReminders, type ReminderState } from '@/rules/days/planReminders'
import { waterMl } from '@/rules/meals/water'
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
    const day = await this.dayStates(user, today)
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
      return {
        meals: new Set(eaten.map(({ mealSlot }) => mealSlot)),
        weighed: weighed.has(date),
        drankMl: Math.round(sum(eaten.map(waterMl))),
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
      case 'meal':
        return { title: reminder.meal, body: t('push.meal.body') }
      case 'weigh':
        return { title: t('push.weigh.title'), body: t('push.weigh.body') }
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private volume({ locale, unitSystem }: Profile, ml: number): string {
    if (unitSystem === 'imperial') return `${Math.round(ml / VOLUME_UNITS.fl_oz)} fl oz`
    const oneDigit = { minimumFractionDigits: 1, maximumFractionDigits: 1 }
    return `${(ml / VOLUME_UNITS.l).toLocaleString(intlLocale(locale), oneDigit)} l`
  }
}
