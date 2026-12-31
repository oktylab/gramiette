import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import { Service } from '@/backend/core/Service'
import { yearOf } from '@/shared/utils/days'
import type { Fact } from '@/shared/enums/energy'
import type { Profile } from '@/backend/database/tables/profiles'
import { RecordRepository } from '@/backend/repositories/profile/RecordRepository'
import { firstGuess } from '@/shared/calculations/energy/firstGuess'
import { personOf } from '@/shared/calculations/energy/person'
import { type Standard, standardOf } from '@/backend/utils/nutrients/reference'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class ReferencePersonService extends Service {
  private readonly records = this.scope.use(RecordRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async on(user: Profile, date: string): Promise<{ standard: Standard; missing: Fact[] }> {
    const weightKg = (await this.records.latest(user.id, 'weight', date))?.value ?? null
    const { person, missing } = personOf(user, weightKg, date)
    const energyKcal = person ? firstGuess(person, energyConfig(user.settings.energyModel)).kcal : null
    const standard = standardOf(user, yearOf(date))
    return { missing, standard: { ...standard, person: { ...standard.person, weightKg, energyKcal } } }
  }
}
