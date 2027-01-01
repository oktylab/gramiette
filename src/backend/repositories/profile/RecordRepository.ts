import { and, asc, count, desc, eq, inArray, lte, sql } from 'drizzle-orm'
import { Repository } from '@/backend/core/Repository'
import { type RecordOf, type RecordRow, records } from '@/backend/database/tables/records'
import type { DataOf, RecordKind } from '@/backend/schemas/profile/recordData'
import type { ScaleKind } from '@/shared/enums/body'
import type { DayRange } from '@/shared/schemas/profile/fields'
import type { FilledDay } from '@/shared/schemas/profile/dataFiles'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class RecordRepository extends Repository {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async list<Kind extends RecordKind>(
    userId: string,
    kinds: readonly Kind[],
    days?: DayRange,
  ): Promise<RecordOf<Kind>[]> {
    const { date, kind } = records
    const inDays = days ? this.daysOf(userId, records, days.from, days.to) : this.rowsOf(userId, records)
    const rows = await this.db
      .select()
      .from(records)
      .where(and(inDays, inArray(kind, [...kinds])))
      .orderBy(date, kind)
    return this.recordsOf(rows, kinds)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  filledDays(userId: string, kinds: readonly RecordKind[]): Promise<FilledDay[]> {
    const { date, kind } = records
    const mine = and(this.rowsOf(userId, records), inArray(kind, [...kinds]))
    return this.db.select({ date, rows: count() }).from(records).where(mine).groupBy(date).orderBy(date)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async first<Kind extends RecordKind>(userId: string, kind: Kind): Promise<RecordOf<Kind> | null> {
    const mine = and(this.rowsOf(userId, records), eq(records.kind, kind))
    const rows = await this.db.select().from(records).where(mine).orderBy(asc(records.date)).limit(1)
    return this.recordsOf(rows, [kind])[0] ?? null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async latest<Kind extends RecordKind>(userId: string, kind: Kind, upTo?: string): Promise<RecordOf<Kind> | null> {
    return (await this.newest(userId, kind, 1, upTo))[0] ?? null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async newest<Kind extends RecordKind>(
    userId: string,
    kind: Kind,
    most: number,
    upTo?: string,
  ): Promise<RecordOf<Kind>[]> {
    const until = upTo === undefined ? undefined : lte(records.date, upTo)
    const mine = and(this.rowsOf(userId, records), eq(records.kind, kind), until)
    const rows = await this.db.select().from(records).where(mine).orderBy(desc(records.date)).limit(most)
    return this.recordsOf(rows, [kind])
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  put<Kind extends RecordKind>(userId: string, date: string, data: DataOf<Kind>): Promise<RecordOf<Kind>> {
    const added = this.db.insert(records).values({ userId, date, data })
    const target = [records.userId, records.kind, records.date]
    const rows = added.onConflictDoUpdate({ target, set: { data } }).returning()
    return this.written(rows.then((written) => this.recordsOf(written, [data.kind])))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async putFromScale(userId: string, readings: (DataOf<ScaleKind> & { date: string })[]): Promise<number> {
    if (!readings.length) return 0
    const { id, data } = records
    const [known, read] = [sql`${data} - 'note'`, sql`excluded.data - 'note'`]
    const written = await this.db
      .insert(records)
      .values(readings.map(({ date, ...reading }) => ({ userId, date, data: reading })))
      .onConflictDoUpdate({
        target: [records.userId, records.kind, records.date],
        set: { data: sql`${data} || (${read})` },
        setWhere: sql`${data} ->> 'source' = 'health' and (${known}) is distinct from (${read})`,
      })
      .returning({ id })
    return written.length
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async remove<Kind extends RecordKind>(
    userId: string,
    id: string,
    kinds: readonly Kind[],
  ): Promise<RecordOf<Kind> | null> {
    const mine = and(this.rowOf(userId, records, id), inArray(records.kind, [...kinds]))
    const rows = await this.db.delete(records).where(mine).returning()
    return this.recordsOf(rows, kinds)[0] ?? null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async removeDays(userId: string, kind: RecordKind, { from, to }: DayRange): Promise<void> {
    await this.db.delete(records).where(and(this.daysOf(userId, records, from, to), eq(records.kind, kind)))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private recordsOf<Kind extends RecordKind>(rows: RecordRow[], kinds: readonly Kind[]): RecordOf<Kind>[] {
    return rows
      .map(({ id, userId, date, createdAt, data }) => ({ id, userId, date, createdAt, ...data }))
      .filter((one): one is RecordOf<Kind> => kinds.some((kind) => kind === one.kind))
  }
}
