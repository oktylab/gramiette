import { BODY_FAT_PERCENT, WEIGHT_KG } from '@/config/body'
import type { ChangedDays, HealthReadings } from '@/contracts/healthReadings'
import { Service } from '@/core/Service'
import type { Profile } from '@/models/profiles'
import { ReadingRepository } from '@/repositories/body/ReadingRepository'
import { readingsToKeep } from '@/rules/body/readingsToKeep'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class ReadingService extends Service {
  private readonly readings = this.scope.use(ReadingRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  save({ id: userId, settings }: Profile, { weight, bodyFat }: HealthReadings): Promise<ChangedDays> {
    const weights = readingsToKeep(weight, 'weight', WEIGHT_KG, settings)
    const fats = readingsToKeep(bodyFat, 'bodyFat', BODY_FAT_PERCENT, settings)
    return this.transaction(async (tx) => ({
      weight: await tx.readings.putFromScale(weights.map((reading) => ({ ...reading, userId, kind: 'weight' }))),
      bodyFat: await tx.readings.putFromScale(fats.map((reading) => ({ ...reading, userId, kind: 'bodyFat' }))),
    }))
  }
}
