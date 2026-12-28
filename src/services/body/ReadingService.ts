import { BODY_FAT_PERCENT, WEIGHT_KG } from '@/config/body'
import type { ChangedDays, HealthReadings } from '@/contracts/healthReadings'
import { Service } from '@/core/Service'
import type { Profile } from '@/models/profiles'
import { MeasurementRepository } from '@/repositories/body/MeasurementRepository'
import { WeightRepository } from '@/repositories/body/WeightRepository'
import { readingsToKeep } from '@/rules/body/readingsToKeep'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class ReadingService extends Service {
  private readonly weights = this.scope.use(WeightRepository)
  private readonly measurements = this.scope.use(MeasurementRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  save({ id: userId, settings }: Profile, { weight, bodyFat }: HealthReadings): Promise<ChangedDays> {
    const weights = readingsToKeep(weight, 'weight', WEIGHT_KG, settings)
    const fats = readingsToKeep(bodyFat, 'bodyFat', BODY_FAT_PERCENT, settings)
    return this.transaction(async (tx) => ({
      weight: await tx.weights.putReadings(
        weights.map(({ value, ...reading }) => ({ ...reading, userId, weightKg: value })),
      ),
      bodyFat: await tx.measurements.putReadings(fats.map((reading) => ({ ...reading, userId, kind: 'bodyFat' }))),
    }))
  }
}
