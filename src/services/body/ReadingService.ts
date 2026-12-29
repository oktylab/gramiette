import { BODY_FAT_PERCENT, WEIGHT_KG } from '@/config/body'
import type { ChangedDays, Reading, ReadingInput, ScaleReadings } from '@/contracts/readings'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import { BODY_KINDS, type BodyKind, isOffScale, originOf } from '@/domain/body'
import type { BodyReading } from '@/models/bodyReadings'
import type { Profile } from '@/models/profiles'
import { ReadingRepository } from '@/repositories/body/ReadingRepository'
import { ProfileRepository } from '@/repositories/profile/ProfileRepository'
import { readingsToKeep } from '@/rules/body/readingsToKeep'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The weight and what was measured with a tape, typed or off a scale.
export class ReadingService extends Service {
  private readonly readings = this.scope.use(ReadingRepository)
  private readonly profiles = this.scope.use(ProfileRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async list(userId: string, days: { from: string; to: string }, kind?: BodyKind): Promise<Reading[]> {
    const rows = await this.readings.list(userId, kind ? [kind] : BODY_KINDS, days)
    return rows.map((row) => this.toReading(row))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  save(userId: string, { date, kind, value, note, source, sourceApp }: ReadingInput): Promise<Reading> {
    return this.transaction(async (tx) => {
      const origin = originOf(source, sourceApp)
      const row = await tx.readings.put({ userId, date, kind, value, note: note ?? null, ...origin })
      if (source === 'health' && isOffScale(kind)) await tx.profiles.unskipReading(userId, kind, date)
      return tx.toReading(row)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  remove(userId: string, id: string): Promise<void> {
    return this.transaction(async (tx) => {
      const gone = await tx.readings.remove(userId, id)
      if (!gone) throw new AppError('not_found', 'reading not found')
      // the scale still has it and would bring it back
      if (gone.source === 'health' && isOffScale(gone.kind)) await tx.profiles.skipReading(userId, gone.kind, gone.date)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  saveFromScale({ id: userId, settings }: Profile, { weight, bodyFat }: ScaleReadings): Promise<ChangedDays> {
    const weights = readingsToKeep(weight, 'weight', WEIGHT_KG, settings)
    const fats = readingsToKeep(bodyFat, 'bodyFat', BODY_FAT_PERCENT, settings)
    return this.transaction(async (tx) => ({
      weight: await tx.readings.putFromScale(weights.map((reading) => ({ ...reading, userId, kind: 'weight' }))),
      bodyFat: await tx.readings.putFromScale(fats.map((reading) => ({ ...reading, userId, kind: 'bodyFat' }))),
    }))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toReading({ id, date, kind, value, note, source, sourceApp }: BodyReading): Reading {
    return { id, date, kind, value, note, source, sourceApp }
  }
}
