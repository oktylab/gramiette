import { and, desc, eq, inArray, lte, min, type SQL, sql } from 'drizzle-orm'
import { Repository } from '@/core/Repository'
import type { BodyKind } from '@/domain/body'
import { type BodyReading, bodyReadings, type NewBodyReading, type ReadingOf } from '@/models/bodyReadings'
import { daysOf, rowOf, rowsOf } from '@/models/conditions'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class ReadingRepository extends Repository {
  private readonly onePerDay = [bodyReadings.userId, bodyReadings.kind, bodyReadings.date]

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // By day. Without days, all there are.
  async list<K extends BodyKind>(
    userId: string,
    kinds: readonly K[],
    days?: { from: string; to: string },
  ): Promise<ReadingOf<K>[]> {
    const { date, kind } = bodyReadings
    const inDays = days ? daysOf(userId, bodyReadings, days.from, days.to) : rowsOf(userId, bodyReadings)
    const rows = await this.db
      .select()
      .from(bodyReadings)
      .where(and(inDays, this.among(kinds)))
      .orderBy(date, kind)
    return rows.filter((row): row is ReadingOf<K> => kinds.some((one) => one === row.kind))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async firstWeighIn(userId: string): Promise<string | null> {
    const first = this.db.select({ date: min(bodyReadings.date) }).from(bodyReadings)
    return (await this.one(first.where(and(rowsOf(userId, bodyReadings), this.among(['weight'])))))?.date ?? null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  latestWeight(userId: string, upTo: string): Promise<{ date: string; kg: number } | null> {
    const { date, value: kg } = bodyReadings
    const known = and(rowsOf(userId, bodyReadings), this.among(['weight']), lte(date, upTo))
    return this.one(this.db.select({ date, kg }).from(bodyReadings).where(known).orderBy(desc(date)).limit(1))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  put(reading: NewBodyReading): Promise<BodyReading> {
    const { userId: _userId, date: _date, kind: _kind, ...said } = reading
    const added = this.db.insert(bodyReadings).values(reading)
    return this.written(added.onConflictDoUpdate({ target: this.onePerDay, set: said }).returning())
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // A typed value stays. The answer counts the days that are new or different.
  async putFromScale(readings: NewBodyReading[]): Promise<number> {
    if (!readings.length) return 0
    const { id, source, value, sourceApp } = bodyReadings
    const read = { value: sql`excluded.value`, sourceApp: sql`excluded.source_app` }
    const differs = sql`(${value}, ${sourceApp}) is distinct from (${read.value}, ${read.sourceApp})`
    const written = await this.db
      .insert(bodyReadings)
      .values(readings)
      .onConflictDoUpdate({ target: this.onePerDay, set: read, setWhere: sql`${source} = 'health' and ${differs}` })
      .returning({ id })
    return written.length
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Null when it is not there.
  remove(userId: string, id: string): Promise<BodyReading | null> {
    return this.one(
      this.db
        .delete(bodyReadings)
        .where(rowOf(userId, bodyReadings, id))
        .returning(),
    )
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private among(kinds: readonly BodyKind[]): SQL | undefined {
    const [only, ...more] = kinds
    return only && !more.length ? eq(bodyReadings.kind, only) : inArray(bodyReadings.kind, [...kinds])
  }
}
