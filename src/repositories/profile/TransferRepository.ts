import { and, asc, eq, getTableColumns, inArray, or } from 'drizzle-orm'
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core'
import { ROWS_PER_INSERT } from '@/config/dataFiles'
import { AppError } from '@/core/errors'
import { Repository } from '@/core/Repository'
import { type FileKind, PERSONAL_KINDS, type PersonalKind, type Row } from '@/domain/dataFile'
import type { FoodSource } from '@/domain/food'
import { activities } from '@/models/activities'
import { bodyReadings } from '@/models/bodyReadings'
import { rowsOf } from '@/models/conditions'
import { days } from '@/models/days'
import { diaryEntries } from '@/models/diaryEntries'
import { type Food, foods } from '@/models/foods'
import { goals } from '@/models/goals'
import { keptFoods } from '@/models/keptFoods'
import { photos } from '@/models/photos'
import { planDays } from '@/models/planDays'
import { recipes } from '@/models/recipes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Tables as rows of JSON, for the file people take to another phone.
export class TransferRepository extends Repository {
  private readonly personal = {
    goals,
    planDays,
    days,
    bodyReadings,
    recipes,
    diaryEntries,
    keptFoods,
    photos,
    activities,
  } satisfies Record<PersonalKind, PgTable>

  private readonly tables: Record<FileKind, PgTable> = {
    ...this.personal,
    foods,
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Always in the same order, so that two exports of the same diary are the same file.
  async rows(kind: PersonalKind, userId: string): Promise<Row[]> {
    const table = this.personal[kind]
    const columns: Record<string, PgColumn> = getTableColumns(table)
    const order = ['date', 'createdAt', 'id', 'foodId'].flatMap((name) => (columns[name] ? [asc(columns[name])] : []))
    const rows: Row[] = await this.db
      .select()
      .from(table)
      .where(rowsOf(userId, table))
      .orderBy(...order)
    return rows.map(({ userId: _userId, ...row }) => row)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The person's own ones and these.
  foods(userId: string, ids: string[]): Promise<Food[]> {
    const taken = or(inArray(foods.id, ids), eq(foods.createdBy, userId))
    return this.db.select().from(foods).where(taken)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Everything of this person but the profile; own foods after the rows that point to them.
  async clear(userId: string): Promise<void> {
    for (const table of PERSONAL_KINDS.map((kind) => this.personal[kind]).reverse())
      await this.db.delete(table).where(rowsOf(userId, table))
    await this.db.delete(foods).where(eq(foods.createdBy, userId))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async foodId(source: FoodSource, sourceId: string): Promise<string | undefined> {
    const { id, source: from, sourceId: number } = foods
    const same = and(eq(from, source), eq(number, sourceId))
    return (await this.one(this.db.select({ id }).from(foods).where(same)))?.id
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async add(kind: FileKind, rows: Row[]): Promise<void> {
    const table: PgTable = this.tables[kind]
    const values = rows.map((row) => this.toColumns(kind, table, row))
    for (let i = 0; i < values.length; i += ROWS_PER_INSERT)
      await this.db.insert(table).values(values.slice(i, i + ROWS_PER_INSERT))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Columns this version does not have are left out.
  private toColumns(kind: string, table: PgTable, row: Row): Row {
    const columns = Object.entries(getTableColumns(table)).filter(([name]) => row[name] !== undefined)
    return Object.fromEntries(
      columns.map(([name, column]) => [name, this.toValue(`${kind}.${name}`, column, row[name])]),
    )
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toValue(name: string, column: PgColumn, value: unknown): unknown {
    const refusal = new AppError('bad_export', `${name} is not valid`)
    if (value === null) {
      if (column.notNull) throw refusal
      return null
    }
    if (column.dataType === 'date') {
      const date = new Date(typeof value === 'string' ? value : NaN)
      if (Number.isNaN(date.getTime())) throw refusal
      return date
    }
    if (typeof value !== (column.dataType === 'json' ? 'object' : column.dataType)) throw refusal
    if (column.enumValues?.length && !column.enumValues.some((one) => one === value)) throw refusal
    return value
  }
}
