import type { NutrientNeeds } from '@/contracts/nutrients'
import { Service } from '@/core/Service'
import { DRI_CODES } from '@/domain/nutrients'
import type { Profile } from '@/models/profiles'
import { ownReference } from '@/rules/nutrients/ownReference'
import { ReferencePersonService } from './ReferencePersonService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class NutrientNeedService extends Service {
  private readonly people = this.scope.use(ReferencePersonService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The numbers the averages are held against.
  async get(user: Profile, date: string): Promise<NutrientNeeds> {
    const { standard } = await this.people.on(user, date)
    const needs: NutrientNeeds['needs'] = {}
    for (const code of DRI_CODES) needs[code] = ownReference(code, standard)?.reference.value
    return { needs }
  }
}
