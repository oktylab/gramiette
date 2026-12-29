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
import { IntakeRepository } from '@/repositories/supplements/IntakeRepository'
import { dayOf } from '@/domain/days'
import { type DayState, planReminders, type ReminderState } from '@/rules/days/planReminders'
import { DRINKS_SLOT, waterMl } from '@/rules/meals/water'
import { dueOn } from '@/rules/supplements/dueOn'
import { TargetService } from '@/services/energy/TargetService'
import { StackService } from '@/services/supplements/StackService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What the phone is told to show in the coming days.
export class ReminderService extends Service {
  private readonly diary = this.scope.use(DiaryStatisticsRepository)
  private readonly intakes = this.scope.use(IntakeRepository)
  private readonly readings = this.scope.use(ReadingRepository)
  private readonly targets = this.scope.use(TargetService)
  private readonly stack = this.scope.use(StackService)

  private readonly lastDay = '9999-12-31'

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async plan(user: Profile): Promise<PlannedReminder[]> {
    const { settings } = user
    const now = new Date()
    const today = dayOf(now, settings.dayStartHour)
    const day = await this.dayStates(user, addDays(today, -WEEK_SUMMARY_DAYS))
    const doses = await this.dosesOf(user, today)
    return planReminders({ settings, day, doses }, now).map((reminder) => ({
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
    const intakes = await this.intakes.list(user.id, from, this.lastDay)
    const targetOn = await this.targets.resolver(user)
    const byDate = Map.groupBy(entries, ({ date }) => date)
    const takenOn = Map.groupBy(
      intakes.filter(({ countsTowardTotals }) => countsTowardTotals),
      ({ date }) => date,
    )
    const weighed = new Set(weights.map(({ date }) => date))
    return (date): DayState => {
      const eaten = byDate.get(date) ?? []
      const taken = takenOn.get(date) ?? []
      const sumOf = (code: 'energy' | 'protein'): number | null =>
        eaten.some(({ nutrients }) => nutrients[code] !== undefined)
          ? sum([...eaten, ...taken].map(({ nutrients }) => nutrients[code] ?? 0))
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
  private async dosesOf(user: Profile, today: string): Promise<ReminderState['doses']> {
    if (!user.settings.supplementReminders) return () => []
    const stack = await this.stack.list(user.id, today)
    return (date) =>
      stack.flatMap(({ active, schedule, supplement, today: { doses } }) => {
        if (!active || !schedule || !dueOn(schedule, date)) return []
        return schedule.times.map((time) => ({
          name: supplement.name,
          time,
          taken: date === today && doses.some((dose) => dose.time === time && dose.taken),
        }))
      })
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
      case 'supplements':
        return { title: t('push.supp.title'), body: reminder.names.join(', ') }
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
