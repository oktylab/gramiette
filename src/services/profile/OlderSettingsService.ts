import { energyConfig } from '@/config/settings/energy'
import { Service } from '@/core/Service'
import { dayOf } from '@/domain/days'
import type { Profile } from '@/models/profiles'
import { TargetRepository } from '@/repositories/energy/TargetRepository'
import { ProfileRepository } from '@/repositories/profile/ProfileRepository'
import { keptSilent } from '@/rules/days/keptSilent'
import { driFactor } from '@/rules/energy/driFactor'
import { olderSettings, weekOf } from '@/rules/energy/olderSettings'
import { personOf } from '@/rules/energy/person'
import { targetsOn } from '@/rules/energy/targetsOn'
import { EnergyDayService } from '@/services/energy/EnergyDayService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Settings of an older version that are kept in another way now. The first estimate could once come from the DRI equations
// of 2023, which becomes a factor set by hand with the same burn; training days become an amount for each weekday,
// what quiet hours silenced is off, and calories that were hidden on Today stay hidden.
export class OlderSettingsService extends Service {
  private readonly energyDays = this.scope.use(EnergyDayService)
  private readonly profiles = this.scope.use(ProfileRepository)
  private readonly targets = this.scope.use(TargetRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Of a database that may be from then; once it is done there is nothing left to find.
  async convert(): Promise<void> {
    await this.transaction(async (tx) => {
      const user = await tx.profiles.first()
      if (user) await tx.keep(user, await tx.profiles.storedSettings(user.id))
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // `user` has what this version reads of `stored`, and saving that leaves the rest behind.
  async keep(user: Profile, stored: unknown): Promise<void> {
    const { isFromDri, schedule, hidesCalories } = olderSettings(stored)
    const reminders = keptSilent(stored, user.settings)
    if (!isFromDri && !schedule && !reminders && !hidesCalories) return
    const today = dayOf(new Date(), user.settings.dayStartHour)
    const activityFactor = isFromDri ? await this.factorOf(user, today) : null
    const energy = targetsOn(await this.targets.list(user.id), today)?.energy
    const { weekdayKcal } = user.settings
    const week = schedule ? weekOf(schedule, energy) : { weekdayKcal, trainingDays: null }
    await this.profiles.update(user.id, {
      ...(activityFactor !== null && { activityFactor }),
      ...(week.trainingDays !== null && { trainingDays: week.trainingDays }),
      settings: {
        ...user.settings,
        ...reminders,
        weekdayKcal: week.weekdayKcal,
        ...(hidesCalories && { showCalories: false }),
      },
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Null without a weight: there was no burn yet to keep.
  private async factorOf(user: Profile, today: string): Promise<number | null> {
    const cfg = energyConfig(user.settings.energyModel)
    const data = await this.energyDays.read(user.id, today, () => undefined, cfg)
    // the model starts at the first weight it knows
    const first = data.days.find((day) => day.weightKg !== undefined)?.weightKg ?? data.lastWeight?.kg ?? null
    const { person } = personOf(user, first, today, data)
    return person && driFactor(person, cfg)
  }
}
