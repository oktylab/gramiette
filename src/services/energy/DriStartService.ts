import { energyConfig } from '@/config/settings/energy'
import { Service } from '@/core/Service'
import { dayOf } from '@/domain/days'
import type { Profile } from '@/models/profiles'
import { ProfileRepository } from '@/repositories/profile/ProfileRepository'
import { driFactor } from '@/rules/energy/driFactor'
import { personOf } from '@/rules/energy/person'
import { EnergyDayService } from './EnergyDayService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The first estimate could once come from the DRI equations of 2023. Who had chosen them keeps the same burn, as a
// factor set by hand.
export class DriStartService extends Service {
  private readonly energyDays = this.scope.use(EnergyDayService)
  private readonly profiles = this.scope.use(ProfileRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Of a database that may be from then; once it is done there is nothing left to find.
  async convert(): Promise<void> {
    await this.transaction(async (tx) => {
      const user = await tx.profiles.first()
      if (user && (await tx.profiles.startsFromDri(user.id))) await tx.keepBurn(user)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Without a weight there was no burn yet to keep.
  async keepBurn(user: Profile): Promise<void> {
    const cfg = energyConfig(user.settings.energyModel)
    const today = dayOf(new Date(), user.settings.dayStartHour)
    const data = await this.energyDays.read(user.id, today, () => undefined, cfg)
    // the model starts at the first weight it knows
    const first = data.days.find((day) => day.weightKg !== undefined)?.weightKg ?? data.lastWeight?.kg ?? null
    const { person } = personOf(user, first, today, data.measured)
    const activityFactor = person && driFactor(person, cfg)
    if (activityFactor) await this.profiles.update(user.id, { activityFactor })
    await this.profiles.forgetDri(user.id)
  }
}
