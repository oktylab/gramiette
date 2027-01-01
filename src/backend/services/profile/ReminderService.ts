import type { PlannedReminder } from '@/shared/schemas/profile/reminders'
import { Service } from '@/backend/core/Service'
import { dayOf } from '@/shared/utils/days'
import { VOLUME_UNITS } from '@/shared/config/system/units'
import { intlLocale } from '@/shared/utils/locales'
import { sum } from '@/shared/utils/numbers'

import { translator } from '@/shared/i18n/language/translator'
import type { Profile } from '@/backend/database/tables/profiles'
import { RecordRepository } from '@/backend/repositories/profile/RecordRepository'
import { DiaryStatisticsRepository } from '@/backend/repositories/diary/DiaryStatisticsRepository'
import { type DayState, planReminders, type Reminder, type ReminderState } from '@/backend/utils/profile/reminders'
import { waterMl } from '@/backend/utils/diary/water'
import { TargetService } from '@/backend/services/energy/TargetService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class ReminderService extends Service {
  private readonly diary = this.scope.use(DiaryStatisticsRepository)
  private readonly records = this.scope.use(RecordRepository)
  private readonly targets = this.scope.use(TargetService)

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
    const entries = await this.diary.lightWithLabels(user.id, from, '9999-12-31')
    const weights = await this.records.list(user.id, ['weight'], { from, to: '9999-12-31' })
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
