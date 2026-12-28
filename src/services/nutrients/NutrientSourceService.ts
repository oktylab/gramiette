import { OWN_SOURCES } from '@/config/nutrients'
import type { NutrientSources } from '@/contracts/nutrients'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import { addDays } from '@/domain/days'
import { type DriCode, type SourcePortion, unitOf } from '@/domain/nutrients'
import type { Profile } from '@/models/profiles'
import { DiaryStatisticsRepository } from '@/repositories/diary/DiaryStatisticsRepository'
import { RichFoodMemory } from '@/repositories/nutrients/RichFoodMemory'
import { RichFoodRepository } from '@/repositories/nutrients/RichFoodRepository'
import { ownReference } from '@/rules/nutrients/ownReference'
import { ownSources } from '@/rules/nutrients/ownSources'
import { ReferencePersonService } from './ReferencePersonService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class NutrientSourceService extends Service {
  private readonly diary = this.scope.use(DiaryStatisticsRepository)
  private readonly people = this.scope.use(ReferencePersonService)
  private readonly richFoods = this.scope.use(RichFoodRepository)
  private readonly memory = this.scope.shared.use(RichFoodMemory)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The foods this person already eats, and apart from them plain foods of the catalogue.
  async list(user: Profile, code: DriCode, per: SourcePortion, today: string): Promise<NutrientSources> {
    const { standard } = await this.people.on(user, today)
    const own = ownReference(code, standard)
    if (!own || own.reference.limit) throw new AppError('invalid_nutrient', 'No sources list for this nutrient')
    const eaten = await this.diary.light(user.id, addDays(today, -OWN_SOURCES.days), today)
    return {
      code,
      unit: unitOf(code),
      reference: own.reference.value,
      mine: ownSources(code, eaten, OWN_SOURCES.most),
      catalogue: await this.memory.get(`${code}:${per}`, () => this.richFoods.top(code, per)),
    }
  }
}
