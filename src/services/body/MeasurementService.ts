import type { Measurement, MeasurementInput } from '@/contracts/measurements'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import { MEASURE_KINDS, type MeasureKind, originOf } from '@/domain/body'
import type { BodyReading } from '@/models/bodyReadings'
import { ReadingRepository } from '@/repositories/body/ReadingRepository'
import { ProfileRepository } from '@/repositories/profile/ProfileRepository'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MeasurementService extends Service {
  private readonly readings = this.scope.use(ReadingRepository)
  private readonly profiles = this.scope.use(ProfileRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async list(userId: string, from: string, to: string): Promise<Measurement[]> {
    const rows = await this.readings.list(userId, MEASURE_KINDS, { from, to })
    return rows.map((row) => this.toMeasurement(row, row.kind))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  save(userId: string, { date, kind, value, source, sourceApp }: MeasurementInput): Promise<Measurement> {
    return this.transaction(async (tx) => {
      const row = await tx.readings.put({ userId, date, kind, value, ...originOf(source, sourceApp) })
      if (source === 'health' && kind === 'bodyFat') await tx.profiles.unskipReading(userId, 'bodyFat', date)
      return tx.toMeasurement(row, kind)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  remove(userId: string, id: string): Promise<void> {
    return this.transaction(async (tx) => {
      const gone = await tx.readings.remove(userId, id, MEASURE_KINDS)
      if (!gone) throw new AppError('not_found', 'measurement not found')
      // the scale still has it and would bring it back; body fat is all it measures here
      if (gone.source === 'health') await tx.profiles.skipReading(userId, 'bodyFat', gone.date)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toMeasurement({ id, date, value, source, sourceApp }: BodyReading, kind: MeasureKind): Measurement {
    return { id, date, kind, value, source, sourceApp }
  }
}
