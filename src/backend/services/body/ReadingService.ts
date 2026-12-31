import type { RecordOf } from '@/backend/database/tables/records'
import { isOffScale, originOf } from '@/backend/utils/body/readingOrigin'
import { BODY_RANGE } from '@/shared/config/body/body'
import type { ChangedDays, Reading, ReadingInput, ScaleReadingsInput } from '@/shared/schemas/body/readings'

import { Service } from '@/backend/core/Service'
import { BODY_KINDS, type BodyKind, type ScaleKind } from '@/shared/enums/body'
import type { Profile } from '@/backend/database/tables/profiles'
import { RecordRepository } from '@/backend/repositories/profile/RecordRepository'
import { readingsToKeep } from '@/backend/utils/body/readingsToKeep'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class ReadingService extends Service {
  private readonly records = this.scope.use(RecordRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async list(userId: string, days: { from: string; to: string }, kind?: BodyKind): Promise<Reading[]> {
    const rows = await this.records.list(userId, kind ? [kind] : BODY_KINDS, days)
    return rows.map((row) => this.toReading(row))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  add(userId: string, { date, kind, value, note, source, sourceApp }: ReadingInput): Promise<Reading> {
    return this.transaction(async (tx) => {
      const said = { kind, value, note: note ?? null, ...originOf(source, sourceApp) }
      const row = await tx.records.put(userId, date, said)
      if (source === 'health' && isOffScale(kind)) await tx.unskip(userId, kind, date)
      return tx.toReading(row)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  remove(userId: string, id: string): Promise<void> {
    return this.transaction(async (tx) => {
      const gone = await tx.records.remove(userId, id, BODY_KINDS)
      const { kind, date, source } = tx.found(gone, 'reading not found')
      if (source === 'health' && isOffScale(kind)) await tx.skip(userId, kind, date)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  import(
    { id: userId, settings: { dayStartHour } }: Profile,
    { weight, bodyFat }: ScaleReadingsInput,
  ): Promise<ChangedDays> {
    return this.transaction(async (tx) => {
      const days = { dayStartHour, skipped: await tx.records.list(userId, ['scaleSkip']) }
      const weights = readingsToKeep(weight, 'weight', BODY_RANGE.weightKg, days)
      const fats = readingsToKeep(bodyFat, 'bodyFat', BODY_RANGE.scaleFatPct, days)
      return {
        weight: await tx.records.putFromScale(userId, weights),
        bodyFat: await tx.records.putFromScale(userId, fats),
      }
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async skip(userId: string, kind: ScaleKind, date: string): Promise<void> {
    const others = (await this.skippedOn(userId, date)).filter((one) => one !== kind)
    await this.records.put(userId, date, { kind: 'scaleSkip', readings: [...others, kind] })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async unskip(userId: string, kind: ScaleKind, date: string): Promise<void> {
    const readings = (await this.skippedOn(userId, date)).filter((one) => one !== kind)
    if (readings.length) await this.records.put(userId, date, { kind: 'scaleSkip', readings })
    else await this.records.removeDays(userId, 'scaleSkip', { from: date, to: date })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async skippedOn(userId: string, date: string): Promise<ScaleKind[]> {
    return (await this.records.list(userId, ['scaleSkip'], { from: date, to: date })).flatMap(
      ({ readings }) => readings,
    )
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toReading({ id, date, kind, value, note, source, sourceApp }: RecordOf<BodyKind>): Reading {
    return { id, date, kind, value, note, source, sourceApp }
  }
}
