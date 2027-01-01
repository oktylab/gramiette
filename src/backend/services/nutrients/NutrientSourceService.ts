import { CATALOGUE_SOURCES, OWN_SOURCES } from '@/backend/config/nutrients/nutrients'
import type { NutrientSources, RichFood } from '@/shared/schemas/nutrients/nutrients'
import { AppError } from '@/shared/core/errors'
import { Service } from '@/backend/core/Service'
import { addDays } from '@/shared/utils/days'
import type { DriCode, SourcePortion } from '@/shared/enums/nutrients'
import { unitOfNutrient } from '@/shared/calculations/nutrients/nutrientMap'
import type { Profile } from '@/backend/database/tables/profiles'
import { DiaryStatisticsRepository } from '@/backend/repositories/diary/DiaryStatisticsRepository'
import { RichFoodRepository } from '@/backend/repositories/nutrients/RichFoodRepository'
import { ownReference } from '@/backend/utils/nutrients/reference'
import { ownSources } from '@/backend/utils/nutrients/sources'
import { ReferencePersonService } from './ReferencePersonService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class NutrientSourceService extends Service {
  private readonly diary = this.scope.use(DiaryStatisticsRepository)
  private readonly people = this.scope.use(ReferencePersonService)
  private readonly richFoods = this.scope.use(RichFoodRepository)
  private readonly known = this.scope.shared.kept<RichFood[]>(CATALOGUE_SOURCES.kept)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async list(user: Profile, code: DriCode, per: SourcePortion, today: string): Promise<NutrientSources> {
    const { standard } = await this.people.on(user, today)
    const own = ownReference(code, standard)
    if (!own || own.reference.limit) throw new AppError('invalid_nutrient', 'No sources list for this nutrient')
    const eaten = await this.diary.light(user.id, addDays(today, -OWN_SOURCES.days), today)
    return {
      code,
      unit: unitOfNutrient(code),
      reference: own.reference.value,
      mine: ownSources(code, eaten, OWN_SOURCES.most),
      catalogue: await this.catalogue(code, per),
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async catalogue(code: DriCode, per: SourcePortion): Promise<RichFood[]> {
    const question = `${code}:${per}`
    const known = this.known.get(question)
    if (known) return known
    const foods = await this.richFoods.top(code, per)
    this.known.set(question, foods)
    return foods
  }
}
