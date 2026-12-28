import { sql } from 'drizzle-orm'
import { Repository } from '@/core/Repository'
import { type BodyMeasurement, bodyMeasurements, type NewBodyMeasurement } from '@/models/bodyMeasurements'
import { daysOf, rowOf, rowsOf } from '@/models/conditions'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MeasurementRepository extends Repository {
  private readonly onePerDay = [bodyMeasurements.userId, bodyMeasurements.date, bodyMeasurements.kind]

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  list(userId: string, from: string, to: string): Promise<BodyMeasurement[]> {
    const { date, kind } = bodyMeasurements
    const inDays = daysOf(userId, bodyMeasurements, from, to)
    return this.db.select().from(bodyMeasurements).where(inDays).orderBy(date, kind)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  all(userId: string): Promise<BodyMeasurement[]> {
    const { date, kind } = bodyMeasurements
    return this.db.select().from(bodyMeasurements).where(rowsOf(userId, bodyMeasurements)).orderBy(date, kind)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  put(measured: NewBodyMeasurement): Promise<BodyMeasurement> {
    const { userId: _userId, date: _date, kind: _kind, ...said } = measured
    const added = this.db.insert(bodyMeasurements).values(measured)
    return this.written(added.onConflictDoUpdate({ target: this.onePerDay, set: said }).returning())
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // A typed value stays. The answer counts the days that are new or different.
  async putReadings(readings: NewBodyMeasurement[]): Promise<number> {
    if (!readings.length) return 0
    const { id, source, value, sourceApp } = bodyMeasurements
    const read = { value: sql`excluded.value`, sourceApp: sql`excluded.source_app` }
    const differs = sql`(${value}, ${sourceApp}) is distinct from (${read.value}, ${read.sourceApp})`
    const written = await this.db
      .insert(bodyMeasurements)
      .values(readings)
      .onConflictDoUpdate({ target: this.onePerDay, set: read, setWhere: sql`${source} = 'health' and ${differs}` })
      .returning({ id })
    return written.length
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  remove(userId: string, id: string): Promise<BodyMeasurement | null> {
    return this.one(
      this.db
        .delete(bodyMeasurements)
        .where(rowOf(userId, bodyMeasurements, id))
        .returning(),
    )
  }
}
