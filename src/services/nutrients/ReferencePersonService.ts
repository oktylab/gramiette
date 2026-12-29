import { energyConfig } from '@/config/settings/energy'
import { Service } from '@/core/Service'
import { yearOf } from '@/domain/days'
import type { Fact } from '@/domain/energy'
import type { Profile } from '@/models/profiles'
import { ReadingRepository } from '@/repositories/body/ReadingRepository'
import { firstGuess } from '@/rules/energy/burn'
import { personOf } from '@/rules/energy/person'
import { type Standard, standardOf } from '@/rules/nutrients/ownReference'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class ReferencePersonService extends Service {
  private readonly readings = this.scope.use(ReadingRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The person as the tables need them on that day, with the facts that would make the references their own.
  async on(user: Profile, date: string): Promise<{ standard: Standard; missing: Fact[] }> {
    const weight = await this.readings.latestWeight(user.id, date)
    const weightKg = weight?.kg ?? null
    const { person, missing } = personOf(user, weightKg, date)
    // the values per unit of energy belong to what the body burns, not to what a diet lets in
    const energyKcal = person ? firstGuess(person, energyConfig(user.settings.energyModel)).kcal : null
    const standard = standardOf(user, yearOf(date))
    return { missing, standard: { ...standard, person: { ...standard.person, weightKg, energyKcal } } }
  }
}
