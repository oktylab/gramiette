import type { Weight, WeightInput } from '@/contracts/bodyWeights'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import { originOf } from '@/domain/body'
import type { BodyReading } from '@/models/bodyReadings'
import { ReadingRepository } from '@/repositories/body/ReadingRepository'
import { ProfileRepository } from '@/repositories/profile/ProfileRepository'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class WeightService extends Service {
  private readonly readings = this.scope.use(ReadingRepository)
  private readonly profiles = this.scope.use(ProfileRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async list(userId: string, from: string, to: string): Promise<Weight[]> {
    const rows = await this.readings.list(userId, ['weight'], { from, to })
    return rows.map((row) => this.toWeight(row))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  save(userId: string, { date, weightKg, note, source, sourceApp }: WeightInput): Promise<Weight> {
    return this.transaction(async (tx) => {
      const row = await tx.readings.put({
        userId,
        date,
        kind: 'weight',
        value: weightKg,
        note: note ?? null,
        ...originOf(source, sourceApp),
      })
      if (source === 'health') await tx.profiles.unskipReading(userId, 'weight', date)
      return tx.toWeight(row)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  remove(userId: string, id: string): Promise<void> {
    return this.transaction(async (tx) => {
      const gone = await tx.readings.remove(userId, id, ['weight'])
      if (!gone) throw new AppError('not_found', 'weight not found')
      // the scale still has it and would bring it back
      if (gone.source === 'health') await tx.profiles.skipReading(userId, 'weight', gone.date)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toWeight({ id, date, value, note, source, sourceApp }: BodyReading): Weight {
    return { id, date, weightKg: value, note, source, sourceApp }
  }
}
