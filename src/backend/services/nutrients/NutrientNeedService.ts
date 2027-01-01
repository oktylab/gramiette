import type { NutrientNeeds } from '@/shared/schemas/nutrients/nutrients'
import { Service } from '@/backend/core/Service'
import { DRI_CODES } from '@/shared/enums/nutrients'
import type { Profile } from '@/backend/database/tables/profiles'
import { ownReference } from '@/backend/utils/nutrients/reference'
import { ReferencePersonService } from './ReferencePersonService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class NutrientNeedService extends Service {
  private readonly people = this.scope.use(ReferencePersonService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async get(user: Profile, date: string): Promise<NutrientNeeds> {
    const { standard } = await this.people.on(user, date)
    const needs: NutrientNeeds = {}
    for (const code of DRI_CODES) {
      const own = ownReference(code, standard)
      if (own) needs[code] = own.reference.value
    }
    return needs
  }
}
