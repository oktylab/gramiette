import type { Measurement, MeasurementInput } from '@/contracts/measurements'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import { originOf } from '@/domain/body'
import type { BodyMeasurement } from '@/models/bodyMeasurements'
import { MeasurementRepository } from '@/repositories/body/MeasurementRepository'
import { ProfileRepository } from '@/repositories/profile/ProfileRepository'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MeasurementService extends Service {
  private readonly measurements = this.scope.use(MeasurementRepository)
  private readonly profiles = this.scope.use(ProfileRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async list(userId: string, from: string, to: string): Promise<Measurement[]> {
    const rows = await this.measurements.list(userId, from, to)
    return rows.map((row) => this.toMeasurement(row))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  save(userId: string, { date, kind, value, source, sourceApp }: MeasurementInput): Promise<Measurement> {
    return this.transaction(async (tx) => {
      const row = await tx.measurements.put({ userId, date, kind, value, ...originOf(source, sourceApp) })
      if (source === 'health' && kind === 'bodyFat') await tx.profiles.unskipReading(userId, 'bodyFat', date)
      return tx.toMeasurement(row)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  remove(userId: string, id: string): Promise<void> {
    return this.transaction(async (tx) => {
      const gone = await tx.measurements.remove(userId, id)
      if (!gone) throw new AppError('not_found', 'measurement not found')
      // the scale still has it and would bring it back; body fat is all it measures here
      if (gone.source === 'health') await tx.profiles.skipReading(userId, 'bodyFat', gone.date)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toMeasurement({ id, date, kind, value, source, sourceApp }: BodyMeasurement): Measurement {
    return { id, date, kind, value, source, sourceApp }
  }
}
